defmodule Swooll.Accounts.EmailCode do
  use Swooll.Schema
  import Ecto.Query
  alias Swooll.Repo

  @ttl_minutes 15
  @max_attempts 5

  schema "email_codes" do
    field :purpose, Ecto.Enum, values: [:confirm_email, :reset_password]
    field :email, :string, redact: true
    field :code_hash, :binary, redact: true
    field :attempts, :integer, default: 0
    field :expires_at, :utc_datetime_usec
    belongs_to :user, Swooll.Accounts.User
    timestamps(updated_at: false)
  end

  def ttl_minutes, do: @ttl_minutes

  def issue(user_id, purpose, email) do
    code = random_code()

    Repo.insert!(
      %__MODULE__{
        user_id: user_id,
        purpose: purpose,
        email: email,
        code_hash: hash(user_id, purpose, code),
        expires_at: DateTime.add(DateTime.utc_now(), @ttl_minutes, :minute)
      },
      on_conflict: {:replace, [:id, :email, :code_hash, :attempts, :expires_at, :created_at]},
      conflict_target: [:user_id, :purpose]
    )

    code
  end

  def redeem(user_id, purpose, code) when is_binary(code) do
    attempt =
      from c in __MODULE__,
        where: c.user_id == ^user_id and c.purpose == ^purpose,
        where: c.attempts < @max_attempts and c.expires_at > ^DateTime.utc_now(),
        select: c

    with {1, [record]} <- Repo.update_all(attempt, inc: [attempts: 1]),
         true <- Plug.Crypto.secure_compare(record.code_hash, hash(user_id, purpose, code)),
         {1, _} <- Repo.delete_all(from c in __MODULE__, where: c.id == ^record.id) do
      {:ok, record.email}
    else
      _ -> {:error, :invalid_code}
    end
  end

  def redeem(_, _, _), do: {:error, :invalid_code}

  defp random_code do
    <<number::64>> = :crypto.strong_rand_bytes(8)
    number |> rem(1_000_000) |> to_string() |> String.pad_leading(6, "0")
  end

  defp hash(user_id, purpose, code) do
    secret = Application.fetch_env!(:swooll, SwoollWeb.Endpoint)[:secret_key_base]
    :crypto.mac(:hmac, :sha256, secret, "#{purpose}:#{user_id}:#{code}")
  end
end
