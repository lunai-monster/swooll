defmodule Swooll.Chat do
  @moduledoc """
  Direct and group conversations.

  Sending is idempotent by `client_id`: retrying after a dropped connection never
  duplicates a message. On reconnect, the client asks for what came after the last id it has.
  """

  import Ecto.Query
  alias Swooll.{Events, Page, Repo, Social}
  alias Swooll.Accounts.User
  alias Swooll.Chat.{Conversation, Message, Participant}

  @max_group_size 50
  @catch_up_limit 100

  def list_conversations(user, params) do
    from(c in Conversation,
      join: p in assoc(c, :participants),
      where: p.user_id == ^user.id,
      preload: [participants: :user]
    )
    |> Page.paginate(params, :activity_id)
    |> Page.update(&decorate(&1, user))
  end

  def fetch_conversation(user, id) do
    mine = from p in Participant, where: p.user_id == ^user.id, select: p.conversation_id

    query =
      from c in Conversation, where: c.id in subquery(mine), preload: [participants: :user]

    with {:ok, conversation} <- Repo.fetch(query, id) do
      {:ok, [conversation] |> decorate(user) |> hd()}
    end
  end

  @doc """
  With one username and no title, opens (or reuses) the direct conversation. With a
  title, creates a group.
  """
  def open_conversation(user, %{"usernames" => usernames} = attrs) when is_list(usernames) do
    usernames =
      usernames |> Enum.filter(&is_binary/1) |> Enum.map(&String.downcase/1) |> Enum.uniq()

    others =
      Repo.all(
        from u in User,
          where: u.username in ^usernames and u.id != ^user.id,
          where: u.id not in subquery(Social.hidden_ids(user.id))
      )

    cond do
      others == [] or length(others) != length(usernames) -> {:error, :invalid_participants}
      length(others) >= @max_group_size -> {:error, :invalid_participants}
      attrs["title"] -> create_group(user, others, attrs)
      match?([_], others) -> open_direct(user, hd(others))
      true -> create_group(user, others, attrs)
    end
  end

  def open_conversation(_, _), do: {:error, :invalid_participants}

  def leave(user, id) do
    with {:ok, %{kind: "group"} = conversation} <- fetch_conversation(user, id) do
      Repo.delete_all(
        from p in Participant,
          where: p.conversation_id == ^conversation.id and p.user_id == ^user.id
      )

      Events.relations_changed([user.id])
      Events.broadcast("chat:" <> conversation.id, "participant.left", %{user: user})
      :ok
    else
      {:ok, _direct} -> {:error, :cannot_leave_direct}
      error -> error
    end
  end

  ## Messages

  def list_messages(user, conversation_id, params) do
    with {:ok, conversation} <- fetch_conversation(user, conversation_id) do
      {:ok, conversation.id |> messages() |> Page.paginate(params)}
    end
  end

  @doc "Messages after `after_id`, oldest first."
  def messages_after(conversation_id, after_id) do
    rows =
      from(m in messages(conversation_id),
        where: m.id > ^after_id,
        order_by: [asc: m.id],
        limit: @catch_up_limit + 1
      )
      |> Repo.all()

    {Enum.take(rows, @catch_up_limit), length(rows) > @catch_up_limit}
  end

  def send_message(user, conversation_id, attrs) do
    with {:ok, conversation} <- fetch_conversation(user, conversation_id),
         :ok <- check_blocks(user, conversation),
         {:ok, changeset} <- validate(user, conversation, attrs) do
      insert_message(user, conversation, changeset)
    end
  end

  def mark_read(user, conversation_id, message_id) do
    with {:ok, conversation} <- fetch_conversation(user, conversation_id),
         {:ok, message} <- Repo.fetch(messages(conversation.id), message_id) do
      # Only moves forward: late receipts never "unread" messages.
      {updated, _} =
        Repo.update_all(
          from(p in Participant,
            where: p.conversation_id == ^conversation.id and p.user_id == ^user.id,
            where: is_nil(p.last_read_message_id) or p.last_read_message_id < ^message.id
          ),
          set: [last_read_message_id: message.id]
        )

      if updated == 1 do
        payload = %{
          conversation_id: conversation.id,
          user_id: user.id,
          last_read_message_id: message.id
        }

        Events.broadcast("chat:" <> conversation.id, "message.read", payload)
        Events.broadcast("user:" <> user.id, "conversation.read", payload)
      end

      :ok
    end
  end

  ## Internals

  defp messages(conversation_id) do
    from m in Message, where: m.conversation_id == ^conversation_id, preload: :user
  end

  defp validate(user, conversation, attrs) do
    changeset =
      Message.changeset(%Message{user_id: user.id, conversation_id: conversation.id}, attrs)

    if changeset.valid?, do: {:ok, changeset}, else: {:error, changeset}
  end

  defp insert_message(user, conversation, changeset) do
    message =
      changeset
      |> Ecto.Changeset.apply_changes()
      |> Map.merge(%{
        id: Ecto.UUID.generate(version: 7, precision: :monotonic),
        created_at: DateTime.utc_now(),
        user: user
      })

    row = Map.take(message, [:id, :conversation_id, :user_id, :client_id, :body, :created_at])

    {:ok, inserted} =
      Repo.transact(fn ->
        {inserted, _} = Repo.insert_all(Message, [row], on_conflict: :nothing)

        if inserted == 1 do
          Repo.update_all(
            from(c in Conversation,
              where: c.id == ^conversation.id and c.activity_id < ^message.id
            ),
            set: [activity_id: message.id]
          )
        end

        {:ok, inserted}
      end)

    if inserted == 1 do
      Events.broadcast("chat:" <> conversation.id, "message.created", %{message: message})

      # Updates the inbox of members who are on another screen.
      for participant <- conversation.participants do
        Events.broadcast("user:" <> participant.user_id, "conversation.updated", %{
          conversation_id: conversation.id,
          last_message: message
        })
      end

      {:ok, message}
    else
      original =
        Repo.one!(
          from m in messages(conversation.id),
            where: m.user_id == ^user.id and m.client_id == ^message.client_id
        )

      {:ok, original}
    end
  end

  defp check_blocks(user, %{kind: "direct"} = conversation) do
    other = Enum.find(conversation.participants, &(&1.user_id != user.id))

    if other && not Social.blocked_between?(user.id, other.user_id),
      do: :ok,
      else: {:error, :forbidden}
  end

  defp check_blocks(_, _), do: :ok

  defp open_direct(user, other) do
    key = [user.id, other.id] |> Enum.sort() |> Enum.join(":")

    case Repo.get_by(Conversation, direct_key: key) do
      nil ->
        changeset =
          %Conversation{kind: "direct", direct_key: key}
          |> Ecto.Changeset.change()
          |> Ecto.Changeset.unique_constraint(:direct_key)

        case create(user, [other], changeset) do
          # Both people opened it at the same time: use the one that won.
          {:error, %Ecto.Changeset{}} -> open_direct(user, other)
          result -> result
        end

      conversation ->
        fetch_conversation(user, conversation.id)
    end
  end

  defp create_group(user, others, attrs) do
    create(user, others, Conversation.group_changeset(%Conversation{kind: "group"}, attrs))
  end

  defp create(user, others, changeset) do
    id = Ecto.UUID.generate(version: 7, precision: :monotonic)

    result =
      Repo.transact(fn ->
        with {:ok, conversation} <-
               changeset |> Ecto.Changeset.change(id: id, activity_id: id) |> Repo.insert() do
          for member <- [user | others] do
            Repo.insert!(%Participant{conversation_id: id, user_id: member.id})
          end

          {:ok, conversation}
        end
      end)

    with {:ok, _} <- result, {:ok, conversation} <- fetch_conversation(user, id) do
      for other <- others do
        Events.broadcast("user:" <> other.id, "conversation.created", %{
          conversation: conversation
        })
      end

      {:ok, conversation}
    end
  end

  defp decorate(conversations, user) do
    ids = Enum.map(conversations, & &1.id)

    unread =
      from(m in Message,
        join: p in Participant,
        on: p.conversation_id == m.conversation_id and p.user_id == ^user.id,
        where: m.conversation_id in ^ids and m.user_id != ^user.id,
        where: is_nil(p.last_read_message_id) or m.id > p.last_read_message_id,
        group_by: m.conversation_id,
        select: {m.conversation_id, count()}
      )
      |> Repo.all()
      |> Map.new()

    activity_ids = Enum.map(conversations, & &1.activity_id)

    last =
      from(m in Message, where: m.id in ^activity_ids, preload: :user)
      |> Repo.all()
      |> Map.new(&{&1.conversation_id, &1})

    Enum.map(conversations, fn c ->
      %{c | unread_count: Map.get(unread, c.id, 0), last_message: Map.get(last, c.id)}
    end)
  end
end
