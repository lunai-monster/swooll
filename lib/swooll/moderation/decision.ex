defmodule Swooll.Moderation.Decision do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key false
  embedded_schema do
    field :action, Ecto.Enum, values: [:dismiss, :remove_content, :suspend_user]
    field :note, :string
    field :days, :integer
    field :permanent, :boolean, default: false
  end

  def parse(attrs) do
    %__MODULE__{}
    |> cast(attrs, [:action, :note, :days, :permanent])
    |> validate_required([:action])
    |> validate_length(:note, max: 1000)
    |> validate_number(:days, greater_than: 0, less_than_or_equal_to: 365)
    |> require_duration()
    |> apply_action(:insert)
  end

  def suspended_until(%{permanent: true}), do: nil
  def suspended_until(%{days: days}), do: DateTime.add(DateTime.utc_now(), days, :day)

  defp require_duration(changeset) do
    suspending? = get_field(changeset, :action) == :suspend_user

    if suspending? and not get_field(changeset, :permanent),
      do: validate_required(changeset, [:days]),
      else: changeset
  end
end
