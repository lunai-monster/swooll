defmodule Swooll.Accounts.Guest do
  alias Swooll.Accounts.User

  @id "00000000-0000-0000-0000-000000000000"

  defmacro id, do: @id

  def new, do: %User{id: @id}
end
