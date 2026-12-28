defmodule Swooll.Repo.Migrations.CreateGyms do
  use Ecto.Migration

  def change do
    create table(:gyms) do
      add :name, :string, null: false
      add :country, :string, size: 2, null: false
      add :region, :string
      add :city, :string, null: false
      add :created_by_id, references(:users, on_delete: :nilify_all)
      timestamps()
    end

    create index(:gyms, [:country, :id])

    create table(:checkins) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :gym_id, references(:gyms, on_delete: :delete_all), null: false
      add :visibility, :string, null: false
      add :expires_at, :utc_datetime_usec, null: false
      add :ended_at, :utc_datetime_usec
      timestamps(updated_at: false)
    end

    create unique_index(:checkins, [:user_id],
             where: "ended_at IS NULL",
             name: :checkins_one_active_per_user
           )

    create index(:checkins, [:gym_id], where: "ended_at IS NULL", name: :checkins_active_by_gym)
  end
end
