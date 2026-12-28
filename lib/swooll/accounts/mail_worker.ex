defmodule Swooll.Accounts.MailWorker do
  use Oban.Worker, queue: :mail, max_attempts: 8
  alias Swooll.Accounts.{Emails, EmailCode, User}
  alias Swooll.{Locale, Mailer, Repo}

  @impl true
  def perform(%{args: %{"purpose" => "confirm_email"} = args}) do
    deliver(Repo.get(User, args["user_id"]), :confirm_email, args)
  end

  def perform(%{args: %{"purpose" => "reset_password"} = args}) do
    deliver(Repo.get_by(User, email: args["email"]), :reset_password, args)
  end

  @impl true
  def timeout(_job), do: :timer.seconds(60)

  defp deliver(nil, _purpose, _args), do: :ok

  defp deliver(user, purpose, args) do
    Locale.put(user.locale || args["locale"])
    code = EmailCode.issue(user.id, purpose, args["email"])

    with {:ok, _} <- purpose |> Emails.build(user, args["email"], code) |> Mailer.deliver() do
      :ok
    end
  end
end
