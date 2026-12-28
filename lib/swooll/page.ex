defmodule Swooll.Page do
  @moduledoc """
  Cursor pagination, newest first.

  Parameters: `cursor` (the previous page's `next_cursor`) and `limit` (1 to 50).
  """

  import Ecto.Query

  defstruct entries: [], next_cursor: nil

  @default_limit 20
  @max_limit 50

  def paginate(query, params, field \\ :id) do
    limit = limit(params["limit"])

    rows =
      query
      |> before(field, params["cursor"])
      |> order_by([q], desc: field(q, ^field))
      |> limit(^(limit + 1))
      |> Swooll.Repo.all()

    entries = Enum.take(rows, limit)
    more? = length(rows) > limit
    %__MODULE__{entries: entries, next_cursor: if(more?, do: Map.get(List.last(entries), field))}
  end

  def map(%__MODULE__{} = page, fun), do: %{page | entries: Enum.map(page.entries, fun)}
  def update(%__MODULE__{} = page, fun), do: %{page | entries: fun.(page.entries)}

  defp before(query, field, cursor) do
    case Ecto.UUID.cast(cursor) do
      {:ok, id} -> where(query, [q], field(q, ^field) < ^id)
      :error -> query
    end
  end

  defp limit(value) when is_binary(value) do
    case Integer.parse(value) do
      {n, ""} -> n |> max(1) |> min(@max_limit)
      _ -> @default_limit
    end
  end

  defp limit(_), do: @default_limit
end
