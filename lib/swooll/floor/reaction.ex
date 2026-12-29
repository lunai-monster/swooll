defmodule Swooll.Floor.Reaction do
  use Ecto.Schema

  @emojis ~w(💪 🔥 👏 😂 ❤️ 🐐 🙌 💯 🎉 🤝 👀 🤔 😮 😢 😅 ✅)

  @primary_key false
  @foreign_key_type Ecto.UUID
  schema "reactions" do
    belongs_to :remark, Swooll.Floor.Remark, primary_key: true
    belongs_to :user, Swooll.Accounts.User, primary_key: true
    field :emoji, :string, primary_key: true
    field :created_at, :utc_datetime_usec
  end

  def emojis, do: @emojis
end
