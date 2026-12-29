defmodule Swooll.Feed.Post do
  use Swooll.Schema

  schema "posts" do
    field :body, :string
    field :visibility, :string, default: "public"
    field :edited_at, :utc_datetime_usec
    field :respects_count, :integer, virtual: true, default: 0
    field :comments_count, :integer, virtual: true, default: 0
    field :respected_by_me, :boolean, virtual: true, default: false
    belongs_to :user, Swooll.Accounts.User
    belongs_to :workout, Swooll.Training.Workout
    has_many :media, Swooll.Media.Media, preload_order: [asc: :position]
    field :media_ids, {:array, Ecto.UUID}, virtual: true, default: []
    timestamps()
  end

  def changeset(post, attrs) do
    post
    |> cast(attrs, [:body, :visibility, :workout_id, :media_ids])
    |> validate_required([:visibility])
    |> validate_length(:body, max: 2000)
    |> validate_inclusion(:visibility, Swooll.Schema.visibilities())
    |> validate_length(:media_ids, max: 10)
    |> Swooll.Media.validate_unique_ids()
    |> require_content()
    |> unique_constraint(:workout_id)
  end

  def edit_changeset(post, attrs) do
    changeset =
      %{post | media_ids: Enum.map(post.media, & &1.id)}
      |> cast(attrs, [:body, :visibility])
      |> validate_required([:visibility])
      |> validate_length(:body, max: 2000)
      |> validate_inclusion(:visibility, Swooll.Schema.visibilities())
      |> require_content()

    if Map.has_key?(changeset.changes, :body),
      do: put_change(changeset, :edited_at, DateTime.utc_now()),
      else: changeset
  end

  defp require_content(changeset) do
    if get_field(changeset, :workout_id) || get_field(changeset, :media_ids) != [],
      do: changeset,
      else: validate_required(changeset, [:body])
  end
end
