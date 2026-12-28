defmodule Swooll.Gyms.Gym do
  use Swooll.Schema

  schema "gyms" do
    field :name, :string
    field :city, :string
    field :region, :string
    field :country, :string
    field :created_by_id, Ecto.UUID
    field :active_count, :integer, virtual: true, default: 0
    timestamps()
  end

  def changeset(gym, attrs) do
    gym
    |> cast(attrs, [:name, :city, :region, :country])
    |> update_change(:country, &(&1 && String.upcase(&1)))
    |> validate_required([:name, :city, :country])
    |> validate_country()
    |> validate_length(:name, max: 100)
    |> validate_length(:city, max: 100)
    |> validate_length(:region, max: 100)
  end

  defp validate_country(changeset) do
    validate_change(changeset, :country, fn :country, code ->
      if Swooll.Countries.valid?(code),
        do: [],
        else: [country: {"is not a valid country", validation: :country}]
    end)
  end
end
