defmodule Swooll.Repo.Migrations.AddHomeCircles do
  use Ecto.Migration

  @homes [
    chat: "Small talk",
    start: "Getting started",
    training: "Training",
    technique: "Technique",
    nutrition: "Food",
    recovery: "Rest and pain",
    progress: "Progress",
    gear: "Gear"
  ]

  def up do
    alter table(:circles) do
      add :home, :boolean, null: false, default: false
    end

    create unique_index(:circles, [:topic], where: "home", name: :circles_home_index)
    flush()
    %{rows: rows} = repo().query!("SELECT x, y FROM circles")
    taken = Enum.map(rows, fn [x, y] -> {x, y} end)

    Enum.reduce(@homes, taken, fn {topic, title}, taken ->
      {x, y} = Swooll.Floor.Layout.place(taken)
      id = Ecto.UUID.dump!(Ecto.UUID.generate(version: 7, precision: :monotonic))
      row = [id, title, to_string(topic), x, y, DateTime.utc_now()]

      repo().query!(
        "INSERT INTO circles (id, activity_id, title, topic, x, y, home, created_at) VALUES ($1, $1, $2, $3, $4, $5, true, $6)",
        row
      )

      [{x, y} | taken]
    end)

    execute """
    UPDATE circles c SET parent_id = h.id FROM circles h
    WHERE h.home AND h.topic = c.topic AND NOT c.home AND c.parent_id IS NULL
    """
  end

  def down do
    execute "DELETE FROM circles WHERE home"

    alter table(:circles) do
      remove :home
    end
  end
end
