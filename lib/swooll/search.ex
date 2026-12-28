defmodule Swooll.Search do
  defmacro matches(field, pattern) do
    quote do: fragment("unaccent(?) ILIKE unaccent(?)", unquote(field), unquote(pattern))
  end

  defmacro matches_any_value(field, pattern) do
    quote do
      fragment(
        "EXISTS (SELECT 1 FROM jsonb_each_text(?) AS t(k, v) WHERE unaccent(t.v) ILIKE unaccent(?))",
        unquote(field),
        unquote(pattern)
      )
    end
  end

  def prefix(term), do: escape(term) <> "%"
  def contains(term), do: "%" <> escape(term) <> "%"

  defp escape(term) when is_binary(term), do: String.replace(term, ~r/([\\%_])/, "\\\\\\1")
  defp escape(_), do: ""
end
