defmodule Swooll.Schema do
  @moduledoc """
  Base for schemas. Ids are monotonic UUIDv7, so ordering by `id` is ordering by
  creation, and the id itself works as the cursor for pagination and for catching up on
  missed events.
  """

  defmacro __using__(_) do
    quote do
      use Ecto.Schema
      import Ecto.Changeset

      @primary_key {:id, Ecto.UUID, autogenerate: [version: 7, precision: :monotonic]}
      @foreign_key_type Ecto.UUID
      @timestamps_opts [type: :utc_datetime_usec, inserted_at: :created_at]
    end
  end

  @visibilities ~w(public followers private)
  def visibilities, do: @visibilities
end
