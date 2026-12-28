defmodule Swooll.Media.Media do
  @moduledoc """
  An uploaded photo or video.

  Lifecycle: `pending` (waiting for the file) -> `processing` -> `ready` or `failed`.
  """

  use Swooll.Schema

  @image_types ~w(image/jpeg image/png image/webp)
  @video_types ~w(video/mp4 video/quicktime)
  @max_image_bytes 15 * 1024 * 1024
  @max_video_bytes 100 * 1024 * 1024

  schema "media" do
    field :kind, Ecto.Enum, values: [:image, :video]
    field :status, Ecto.Enum, values: [:pending, :processing, :ready, :failed], default: :pending
    field :content_type, :string
    field :byte_size, :integer
    field :alt, :string
    field :width, :integer
    field :height, :integer
    field :duration_ms, :integer
    field :failure, :string
    field :position, :integer
    field :post_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    timestamps()
  end

  def changeset(media, attrs) do
    media
    |> cast(attrs, [:content_type, :byte_size, :alt])
    |> validate_required([:content_type, :byte_size])
    |> validate_inclusion(:content_type, @image_types ++ @video_types)
    |> validate_length(:alt, max: 500)
    |> put_kind()
    |> validate_size()
  end

  defp put_kind(changeset) do
    kind = if get_field(changeset, :content_type) in @video_types, do: :video, else: :image
    put_change(changeset, :kind, kind)
  end

  defp validate_size(changeset) do
    max = if get_field(changeset, :kind) == :video, do: @max_video_bytes, else: @max_image_bytes
    validate_number(changeset, :byte_size, greater_than: 0, less_than_or_equal_to: max)
  end
end
