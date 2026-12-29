defmodule Swooll.Repo.Migrations.AddPostEditedAt do
  use Ecto.Migration

  def change do
    alter table(:posts) do
      add :edited_at, :utc_datetime_usec
    end
  end
end
