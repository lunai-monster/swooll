defmodule Swooll.Locale do
  @default "en"
  @supported ~w(en pt-BR es)

  def supported, do: @supported

  def current, do: Process.get(__MODULE__, @default)

  def put(locale) do
    locale = if locale in @supported, do: locale, else: @default
    Process.put(__MODULE__, locale)
    Gettext.put_locale(SwoollWeb.Gettext, String.replace(locale, "-", "_"))
    locale
  end

  def match(tag) when is_binary(tag) do
    tag = tag |> String.trim() |> String.replace("_", "-") |> String.downcase()

    Enum.find(@supported, &(String.downcase(&1) == tag)) ||
      Enum.find(@supported, &(language(&1) == language(tag)))
  end

  def match(_), do: nil

  def from_accept_language(header) when is_binary(header) do
    header
    |> String.split(",")
    |> Enum.map(&parse_range/1)
    |> Enum.filter(fn {_, q} -> q > 0 end)
    |> Enum.sort_by(fn {_, q} -> q end, :desc)
    |> Enum.find_value(fn {tag, _} -> match(tag) end)
  end

  def from_accept_language(_), do: nil

  def pick(translations, locale), do: translations[locale] || translations[@default]

  def sort_key(text) do
    text |> String.normalize(:nfd) |> String.replace(~r/\p{Mn}/u, "") |> String.downcase()
  end

  defp language(tag), do: tag |> String.downcase() |> String.split("-") |> hd()

  defp parse_range(range) do
    [tag | params] = String.split(range, ";")

    quality =
      Enum.find_value(params, 1.0, fn param ->
        with "q=" <> value <- String.trim(param),
             {q, _} <- Float.parse(value),
             do: q,
             else: (_ -> nil)
      end)

    {tag, quality}
  end
end
