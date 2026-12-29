defmodule Swooll.Notifications do
  import Ecto.Query
  alias Swooll.{Events, Page, Repo, Social}
  alias Swooll.Notifications.Notification

  def notify(user_id, actor, kind, refs \\ [])
  def notify(user_id, %{id: user_id}, _kind, _refs), do: :ok

  def notify(user_id, actor, kind, refs) do
    id = Ecto.UUID.generate(version: 7, precision: :monotonic)

    row =
      Map.merge(Map.new(refs), %{
        id: id,
        user_id: user_id,
        actor_id: actor.id,
        kind: kind,
        created_at: DateTime.utc_now()
      })

    case Repo.insert_all(Notification, [row], on_conflict: :nothing) do
      {1, _} ->
        notification = struct(Notification, Map.put(row, :actor, actor))

        Events.broadcast("user:" <> user_id, "notification.created", %{
          notification: notification,
          unread_count: unread_count(user_id)
        })

      {0, _} ->
        :ok
    end
  end

  def list(user, params) do
    user |> base() |> preload(:actor) |> Page.paginate(params)
  end

  def unread_count(user_id) do
    Repo.aggregate(
      from(n in base(%{id: user_id}), where: is_nil(n.read_at)),
      :count
    )
  end

  def mark_all_read(user) do
    Repo.update_all(
      from(n in Notification, where: n.user_id == ^user.id and is_nil(n.read_at)),
      set: [read_at: DateTime.utc_now()]
    )

    Events.broadcast("user:" <> user.id, "notifications.read", %{unread_count: 0})
    :ok
  end

  def mark_circle_read(user, circle_id, remark_id) do
    waiting =
      from n in Notification,
        where: n.user_id == ^user.id and is_nil(n.read_at),
        where: n.circle_id == ^circle_id and n.remark_id <= ^remark_id

    {seen, _} = Repo.update_all(waiting, set: [read_at: DateTime.utc_now()])

    if seen > 0 do
      count = unread_count(user.id)
      Events.broadcast("user:" <> user.id, "notifications.read", %{unread_count: count})
    end

    :ok
  end

  defp base(user) do
    from n in Notification,
      where: n.user_id == ^user.id,
      where: n.actor_id not in subquery(Social.hidden_ids(user.id))
  end
end
