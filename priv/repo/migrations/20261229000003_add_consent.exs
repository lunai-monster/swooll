defmodule Swooll.Repo.Migrations.AddConsent do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :birth_date, :date
      add :terms_version, :string
      add :terms_accepted_at, :utc_datetime_usec
    end
  end
end
