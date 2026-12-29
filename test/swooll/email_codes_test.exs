defmodule Swooll.EmailCodesTest do
  use Swooll.DataCase
  use Oban.Testing, repo: Swooll.Repo
  import Swooll.Fixtures
  import Swoosh.TestAssertions
  alias Swooll.Accounts
  alias Swooll.Accounts.{EmailCode, MailWorker, User}

  setup do
    ana = user("ana#{System.unique_integer([:positive])}")
    Repo.delete_all(Oban.Job)
    %{ana: ana}
  end

  defp mailed_code do
    [job] = all_enqueued(worker: MailWorker)
    :ok = perform_job(MailWorker, job.args)
    Repo.delete_all(Oban.Job)
    assert_received {:email, email}
    [code] = Regex.run(~r/^\d{6}$/m, email.text_body)
    {code, email}
  end

  defp wrong(code), do: if(code == "000000", do: "111111", else: "000000")

  test "registration mails a code that confirms the address once" do
    {:ok, {user, _}} =
      Accounts.register(%{
        "username" => "newcomer",
        "email" => "newcomer@example.com",
        "name" => "New",
        "password" => password(),
        "birth_date" => "1995-03-15",
        "accept_terms" => true,
        "locale" => "pt-BR"
      })

    {code, email} = mailed_code()
    assert email.subject == "Confirme seu e-mail no Swooll"
    assert email.to == [{"New", "newcomer@example.com"}]

    assert {:error, :invalid_code} = Accounts.confirm_email(user, wrong(code))

    assert {:ok, %User{email_confirmed_at: %DateTime{}} = user} =
             Accounts.confirm_email(user, code)

    assert {:error, :invalid_code} = Accounts.confirm_email(user, code)
    assert {:error, :email_already_confirmed} = Accounts.request_confirmation(user)
  end

  test "five wrong guesses or time invalidate the code", %{ana: ana} do
    code = EmailCode.issue(ana.id, :confirm_email, ana.email)
    for _ <- 1..5, do: assert({:error, _} = Accounts.confirm_email(ana, wrong(code)))
    assert {:error, :invalid_code} = Accounts.confirm_email(ana, code)

    code = EmailCode.issue(ana.id, :confirm_email, ana.email)
    Repo.update_all(EmailCode, set: [expires_at: DateTime.add(DateTime.utc_now(), -1)])
    assert {:error, :invalid_code} = Accounts.confirm_email(ana, code)
  end

  test "a new address only replaces the old one after confirmation", %{ana: ana} do
    new = "new-#{ana.username}@example.com"
    assert {:error, :invalid_credentials} = Accounts.request_email_change(ana, new, "wrong")
    :ok = Accounts.request_email_change(ana, new, password())
    {code, email} = mailed_code()
    assert email.to == [{ana.name, new}]
    assert Repo.reload(ana).email == ana.email
    assert {:ok, %{email: ^new}} = Accounts.confirm_email(ana, code)
  end

  test "a reset changes the password and ends every session", %{ana: ana} do
    {:ok, {_, token}} = Accounts.login(ana.username, password())
    :ok = Accounts.request_password_reset(String.upcase(ana.email))
    {code, _} = mailed_code()

    assert {:error, %Ecto.Changeset{}} = Accounts.reset_password(ana.email, code, "short")
    assert {:error, :invalid_code} = Accounts.confirm_email(ana, code)
    assert {:ok, [_, _]} = Accounts.reset_password(ana.email, code, "brand-new-password")
    assert {:error, :unauthorized} = Accounts.authenticate(token)
    assert {:ok, _} = Accounts.login(ana.username, "brand-new-password")
    assert Repo.reload(ana).email_confirmed_at
  end

  test "a reset cancels a pending address change", %{ana: ana} do
    hijack = EmailCode.issue(ana.id, :confirm_email, "intruder@example.com")
    code = EmailCode.issue(ana.id, :reset_password, ana.email)
    {:ok, _} = Accounts.reset_password(ana.email, code, "brand-new-password")
    assert {:error, :invalid_code} = Accounts.confirm_email(ana, hijack)
    assert Repo.reload(ana).email == ana.email
  end

  test "unknown addresses look the same and receive nothing" do
    email = "nobody#{System.unique_integer([:positive])}@example.com"
    assert :ok = Accounts.request_password_reset(email)
    [job] = all_enqueued(worker: MailWorker)
    assert :ok = perform_job(MailWorker, job.args)
    assert_no_email_sent()

    assert {:error, :invalid_code} =
             Accounts.reset_password(email, "123456", "long-enough-password")
  end

  test "requests are limited, silently for resets", %{ana: ana} do
    for _ <- 1..5, do: assert(:ok = Accounts.request_confirmation(ana))
    assert {:error, :rate_limited} = Accounts.request_confirmation(ana)
    Repo.delete_all(Oban.Job)
    for _ <- 1..7, do: assert(:ok = Accounts.request_password_reset(ana.email))
    assert length(all_enqueued(worker: MailWorker)) == 5
  end
end
