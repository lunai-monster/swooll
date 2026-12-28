defmodule Swooll.Accounts.Emails do
  use Gettext, backend: SwoollWeb.Gettext
  import Swoosh.Email
  alias Swooll.Accounts.EmailCode

  def build(purpose, user, address, code) do
    {subject, intro, warning} = texts(purpose)

    body =
      Enum.join(
        [
          dgettext("emails", "Hi, %{name}!", name: user.name),
          intro,
          code,
          dgettext("emails", "It expires in %{minutes} minutes.",
            minutes: EmailCode.ttl_minutes()
          ),
          warning
        ],
        "\n\n"
      )

    new()
    |> to({user.name, address})
    |> from(Application.fetch_env!(:swooll, :mail_from))
    |> subject(subject)
    |> text_body(body <> "\n")
  end

  defp texts(:confirm_email) do
    {dgettext("emails", "Confirm your email on Swooll"),
     dgettext("emails", "Use this code to confirm your email:"),
     dgettext("emails", "If you didn't ask for this, ignore this message.")}
  end

  defp texts(:reset_password) do
    {dgettext("emails", "Reset your Swooll password"),
     dgettext("emails", "Use this code to choose a new password:"),
     dgettext(
       "emails",
       "If you didn't ask for this, your password is still safe. Don't share the code."
     )}
  end
end
