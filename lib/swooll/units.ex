defmodule Swooll.Units do
  @moduledoc "Conversion between kg, how everything is stored, and lb."

  @kg_per_lb Decimal.new("0.45359237")

  def lb_to_kg(lb), do: Decimal.mult(lb, @kg_per_lb)
  def kg_to_lb(kg), do: Decimal.div(kg, @kg_per_lb)
  def to_float(value), do: value |> Decimal.round(2) |> Decimal.to_float()
end
