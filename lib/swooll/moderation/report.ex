defmodule Swooll.Moderation.Report do
  use Swooll.Schema

  schema "reports" do
    field :target_kind, Ecto.Enum, values: [:post, :comment, :message, :circle, :remark, :user]
    field :target_id, Ecto.UUID

    field :reason, Ecto.Enum,
      values: [:spam, :harassment, :hate, :nudity, :violence, :self_harm, :impersonation, :other]

    field :details, :string
    field :snapshot, :map
    field :status, Ecto.Enum, values: [:open, :resolved], default: :open
    field :resolution, Ecto.Enum, values: [:dismiss, :remove_content, :suspend_user]
    field :note, :string
    field :resolved_at, :utc_datetime_usec
    belongs_to :reporter, Swooll.Accounts.User
    belongs_to :target_user, Swooll.Accounts.User
    belongs_to :resolved_by, Swooll.Accounts.User
    timestamps(updated_at: false)
  end

  def changeset(report, attrs) do
    report
    |> cast(attrs, [:target_kind, :target_id, :reason, :details])
    |> validate_required([:target_kind, :target_id, :reason])
    |> validate_length(:details, max: 1000)
    |> unique_constraint(:target_id, name: :reports_one_open_per_reporter)
  end
end
