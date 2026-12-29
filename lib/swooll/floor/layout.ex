defmodule Swooll.Floor.Layout do
  @spacing 400
  @turn 2.399963

  def place(taken, near \\ nil)

  def place(taken, nil), do: search(taken, {0, 0}, 0)
  def place(taken, near), do: search(taken, near, 1)

  defp search(taken, {cx, cy} = center, step) do
    reach = @spacing * :math.sqrt(step) * 0.62
    x = round(cx + reach * 1.25 * :math.cos(step * @turn))
    y = round(cy + reach * 0.85 * :math.sin(step * @turn))
    if free?(taken, x, y), do: {x, y}, else: search(taken, center, step + 1)
  end

  defp free?(taken, x, y),
    do: Enum.all?(taken, fn {a, b} -> :math.sqrt((a - x) ** 2 + (b - y) ** 2) >= @spacing end)
end
