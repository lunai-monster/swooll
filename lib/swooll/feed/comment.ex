defmodule Swooll.Feed.Comment do
  use Swooll.Schema

  schema "comments" do
    field :body, :string
    belongs_to :user, Swooll.Accounts.User
    belongs_to :post, Swooll.Feed.Post
    timestamps(updated_at: false)
  end

  def changeset(comment, attrs) do
    comment
    |> cast(attrs, [:body])
    |> validate_required([:body])
    |> validate_length(:body, max: 1000)
  end
end
