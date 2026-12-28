defmodule Swooll.Repo do
  use Ecto.Repo, otp_app: :swooll, adapter: Ecto.Adapters.Postgres

  import Ecto.Query

  @doc "Fetches by id, treating a malformed id as not found."
  def fetch(queryable, id) do
    with {:ok, id} <- Ecto.UUID.cast(id),
         %{} = record <- one(from(q in queryable, where: q.id == ^id)) do
      {:ok, record}
    else
      _ -> {:error, :not_found}
    end
  end
end
