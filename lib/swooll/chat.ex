defmodule Swooll.Chat do
  import Ecto.Query
  alias Swooll.{Events, Media, Page, Repo, Social}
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

  def list_messages(user, conversation_id, params) do
    with {:ok, conversation} <- fetch_conversation(user, conversation_id) do
      {:ok, conversation.id |> messages() |> Page.paginate(params)}
    end
  end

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

  def fetch_message(user, id) do
    mine = from p in Participant, where: p.user_id == ^user.id, select: p.conversation_id

    Repo.fetch(
      from(m in Message, where: m.conversation_id in subquery(mine), preload: :media),
      id
    )
  end

  def delete_message(user, id),
    do: remove_message(from(m in Message, where: m.user_id == ^user.id), id)

  def remove_message(query \\ Message, id) do
    with {:ok, message} <- Repo.fetch(query, id) do
      {:ok, _} =
        Repo.transact(fn ->
          media_ids = Media.ids_of_message(message.id)
          Repo.delete_all(from m in Media.Media, where: m.id in ^media_ids)
          Repo.delete_all(from m in Message, where: m.id == ^message.id)
          {:ok, Media.purge(media_ids)}
        end)

      announce_deletion(message)
    end
  end

  defp announce_deletion(%{id: id, conversation_id: conversation_id}) do
    payload = %{id: id, conversation_id: conversation_id}
    Events.broadcast("chat:" <> conversation_id, "message.deleted", payload)

    members =
      Repo.all(
        from p in Participant, where: p.conversation_id == ^conversation_id, select: p.user_id
      )

    Enum.each(members, &Events.broadcast("user:" <> &1, "message.deleted", payload))
  end

  def mark_read(user, conversation_id, message_id) do
    with {:ok, conversation} <- fetch_conversation(user, conversation_id),
         {:ok, message} <- Repo.fetch(messages(conversation.id), message_id) do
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

  defp messages(conversation_id) do
    from m in Message, where: m.conversation_id == ^conversation_id, preload: [:user, :media]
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

    result =
      Repo.transact(fn ->
        with {1, _} <- Repo.insert_all(Message, [row], on_conflict: :nothing),
             {:ok, media} <- Media.attach(user, message.media_ids, {:message_id, message.id}) do
          Repo.update_all(
            from(c in Conversation,
              where: c.id == ^conversation.id and c.activity_id < ^message.id
            ),
            set: [activity_id: message.id]
          )

          {:ok, %{message | media: media}}
        else
          {0, _} -> {:error, :already_sent}
          error -> error
        end
      end)

    with {:ok, message} <- result do
      Events.broadcast("chat:" <> conversation.id, "message.created", %{message: message})

      for participant <- conversation.participants do
        Events.broadcast("user:" <> participant.user_id, "conversation.updated", %{
          conversation_id: conversation.id,
          last_message: message
        })
      end

      {:ok, message}
    else
      {:error, :already_sent} ->
        original =
          from m in messages(conversation.id),
            where: m.user_id == ^user.id and m.client_id == ^message.client_id

        {:ok, Repo.one!(original)}

      error ->
        error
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

    newest =
      from m in Message,
        where: m.conversation_id == parent_as(:conversation).id,
        order_by: [desc: m.id],
        limit: 1,
        select: m.id

    last_ids =
      from c in Conversation,
        as: :conversation,
        where: c.id in ^ids,
        inner_lateral_join: n in subquery(newest),
        on: true,
        select: n.id

    last =
      from(m in Message, where: m.id in subquery(last_ids), preload: [:user, :media])
      |> Repo.all()
      |> Map.new(&{&1.conversation_id, &1})

    Enum.map(conversations, fn c ->
      %{c | unread_count: Map.get(unread, c.id, 0), last_message: Map.get(last, c.id)}
    end)
  end
end
