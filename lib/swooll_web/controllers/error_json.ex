defmodule SwoollWeb.ErrorJSON do
  @moduledoc "Unhandled errors (unknown route, malformed JSON, 500) in the API format."

  def render(template, _assigns) do
    status = template |> String.split(".") |> hd()

    code =
      case status do
        "404" -> "not_found"
        "500" -> "internal_error"
        "4" <> _ -> "bad_request"
        _ -> "internal_error"
      end

    %{error: %{code: code, message: SwoollWeb.Errors.message(code)}}
  end
end
