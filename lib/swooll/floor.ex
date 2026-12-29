defmodule Swooll.Floor do
  import Ecto.Query
  alias Swooll.{Events, Page, RateLimiter, Repo, Social}
  alias Swooll.Floor.{Circle, Layout, Remark}
  alias Swooll.Training.Workout

  @warm_days 7
  @floor_size 40
  @preview 120
  @preloads [:user, origin: :user]

  def list_floor(user) do
    user
    |> circles()
    |> where([c], c.activity_id > ^warm_since())
    |> order_by([c], desc: c.activity_id)
    |> limit(@floor_size)
    |> Repo.all()
    |> decorate(user)
  end

  def list_circles(user, params) do
    user
    |> circles()
    |> matching(params["q"])
    |> Page.paginate(params, :activity_id)
    |> Page.update(&decorate(&1, user))
  end

  def fetch_circle(user, id) do
    with {:ok, circle} <- Repo.fetch(circles(user), id),
         do: {:ok, [circle] |> decorate(user) |> hd()}
  end

  def open_circle(user, attrs) do
    changeset = Circle.changeset(%Circle{user_id: user.id}, attrs)

    with {:ok, _} <- Ecto.Changeset.apply_action(changeset, :insert),
         {:ok, origin} <- fetch_origin(user, attrs["origin_id"]),
         :ok <- RateLimiter.hit({:circle, user.id}, 10, :timer.hours(1)),
         {:ok, circle} <- insert_circle(changeset, origin),
         {:ok, circle} <- fetch_circle(user, circle.id) do
      Events.broadcast("floor", "circle.created", %{circle: circle})
      {:ok, circle}
    end
  end

  def close_circle(user, id) do
    with {:ok, circle} <- Repo.fetch(from(c in Circle, where: c.user_id == ^user.id), id) do
      others = from r in Remark, where: r.circle_id == ^circle.id and r.user_id != ^user.id
      if Repo.exists?(others), do: {:error, :forbidden}, else: remove_circle(circle.id)
    end
  end

  def remove_circle(id) do
    with {:ok, circle} <- Repo.fetch(Circle, id) do
      Repo.delete_all(from c in Circle, where: c.id == ^circle.id)
      Events.broadcast("floor", "circle.removed", %{id: circle.id})
      Events.broadcast("circle:" <> circle.id, "circle.removed", %{id: circle.id})
    end
  end

  def list_remarks(user, circle_id, params) do
    with {:ok, circle} <- fetch_circle(user, circle_id),
         do: {:ok, user |> remarks(circle.id) |> Page.paginate(params)}
  end

  def fetch_remark(user, id) do
    Repo.fetch(
      from(r in Remark,
        where: r.user_id not in subquery(Social.hidden_ids(user.id)),
        preload: :user
      ),
      id
    )
  end

  def speak(user, circle_id, attrs) do
    with {:ok, circle} <- fetch_circle(user, circle_id),
         changeset = Remark.changeset(%Remark{user_id: user.id, circle_id: circle.id}, attrs),
         {:ok, remark} <- Ecto.Changeset.apply_action(changeset, :insert) do
      insert_remark(user, circle, remark)
    end
  end

  def delete_remark(user, id),
    do: remove_remark(from(r in Remark, where: r.user_id == ^user.id), id)

  def remove_remark(query \\ Remark, id) do
    with {:ok, remark} <- Repo.fetch(query, id) do
      {:ok, _} =
        Repo.transact(fn ->
          {deleted, _} = Repo.delete_all(from r in Remark, where: r.id == ^remark.id)
          bump(remark.circle_id, inc: [remarks_count: -deleted])
          {:ok, deleted}
        end)

      Events.broadcast("circle:" <> remark.circle_id, "remark.deleted", %{id: remark.id})
    end
  end

  def training?(user) do
    Repo.exists?(
      from w in Workout,
        where: w.user_id == ^user.id and is_nil(w.finished_at) and w.visibility == "public"
    )
  end

  def veil(%Circle{origin: %Remark{user_id: author}} = circle, hidden) do
    if author in hidden, do: %{circle | origin: nil}, else: circle
  end

  def veil(circle, _hidden), do: circle

  defp circles(user) do
    from c in Circle,
      where: is_nil(c.user_id) or c.user_id not in subquery(Social.hidden_ids(user.id)),
      preload: ^@preloads
  end

  defp remarks(user, circle_id) do
    from r in Remark,
      where: r.circle_id == ^circle_id,
      where: r.user_id not in subquery(Social.hidden_ids(user.id)),
      preload: :user
  end

  defp matching(query, q) when is_binary(q) do
    case String.trim(q) do
      "" -> query
      q -> where(query, [c], fragment("position(lower(?) in lower(?)) > 0", ^q, c.title))
    end
  end

  defp matching(query, _), do: query

  defp decorate(circles, user) do
    hidden = Social.relations(user.id).hidden
    ids = Enum.map(circles, & &1.id)

    heat =
      from(r in Remark,
        where: r.circle_id in ^ids and r.id > ^since(:timer.hours(1)),
        group_by: r.circle_id,
        select: {r.circle_id, count()}
      )
      |> Repo.all()
      |> Map.new()

    Enum.map(circles, &veil(%{&1 | heat: Map.get(heat, &1.id, 0)}, hidden))
  end

  defp fetch_origin(_user, nil), do: {:ok, nil}
  defp fetch_origin(user, id), do: fetch_remark(user, id)

  defp insert_circle(changeset, origin) do
    id = Ecto.UUID.generate(version: 7, precision: :monotonic)

    Repo.transact(fn ->
      lock_layout()

      near =
        origin && Repo.one(from c in Circle, where: c.id == ^origin.circle_id, select: {c.x, c.y})

      {x, y} = Layout.place(taken(), near)

      changeset
      |> Ecto.Changeset.change(
        id: id,
        activity_id: id,
        x: x,
        y: y,
        origin_id: origin && origin.id,
        parent_id: origin && origin.circle_id
      )
      |> Repo.insert()
    end)
  end

  defp insert_remark(user, circle, remark) do
    remark = %{
      remark
      | id: Ecto.UUID.generate(version: 7, precision: :monotonic),
        created_at: DateTime.utc_now(),
        user: user
    }

    row = Map.take(remark, [:id, :circle_id, :user_id, :client_id, :body, :created_at])

    {:ok, inserted} =
      Repo.transact(fn ->
        {inserted, _} = Repo.insert_all(Remark, [row], on_conflict: :nothing)
        if inserted == 1, do: warm(circle, remark)
        {:ok, inserted}
      end)

    if inserted == 1 do
      announce(circle, remark)
      {:ok, remark}
    else
      {:ok,
       Repo.one!(
         from r in remarks(user, circle.id),
           where: r.client_id == ^remark.client_id and r.user_id == ^user.id
       )}
    end
  end

  defp warm(%{activity_id: activity_id} = circle, remark) do
    if activity_id < warm_since() do
      lock_layout()
      {x, y} = Layout.place(taken())
      bump(circle.id, set: [x: x, y: y])
    end

    bump(circle.id, set: [activity_id: remark.id], inc: [remarks_count: 1])
  end

  defp announce(%{activity_id: activity_id} = circle, remark) do
    if activity_id < warm_since() do
      {:ok, circle} = fetch_circle(remark.user, circle.id)
      Events.broadcast("floor", "circle.created", %{circle: circle})
    end

    Events.broadcast("circle:" <> circle.id, "remark.created", %{remark: remark})

    Events.broadcast("floor", "circle.spoke", %{
      circle_id: circle.id,
      remark_id: remark.id,
      user_id: remark.user_id,
      body: String.slice(remark.body, 0, @preview)
    })
  end

  defp bump(id, changes), do: Repo.update_all(from(c in Circle, where: c.id == ^id), changes)
  defp lock_layout, do: Repo.query!("SELECT pg_advisory_xact_lock(7201)")

  defp taken do
    Repo.all(from c in Circle, where: c.activity_id > ^warm_since(), select: {c.x, c.y})
  end

  defp warm_since, do: since(:timer.hours(24 * @warm_days))

  defp since(ms) do
    time = System.system_time(:millisecond) - ms
    {:ok, id} = Ecto.UUID.load(<<time::48, 7::4, 0::12, 2::2, 0::62>>)
    id
  end
end
