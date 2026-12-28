defmodule SwoollWeb.Gettext do
  @moduledoc "API messages. Translations live in `priv/gettext`."
  use Gettext.Backend, otp_app: :swooll
end
