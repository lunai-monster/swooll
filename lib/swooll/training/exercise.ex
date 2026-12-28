defmodule Swooll.Training.Exercise do
  use Swooll.Schema

  schema "exercises" do
    field :slug, :string
    # Name by language: %{"en" => "Bench press", "pt-BR" => "Supino reto"}
    field :names, :map
    field :muscle_group, :string
    field :equipment, :string
    timestamps(updated_at: false)
  end
end
