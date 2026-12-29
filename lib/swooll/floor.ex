defmodule Swooll.Floor do
  import Ecto.Query
  alias Swooll.{Events, Media, Notifications, Page, RateLimiter, Repo, Social}
  alias Swooll.Accounts.User
  alias Swooll.Floor.{Circle, Layout, Reaction, Remark, Visit, Vote}
  alias Swooll.Training.Workout

  @warm_days 7
  @floor_size 40
  @preview 120
  @preloads [:user, origin: :user]
  @emojis Reaction.emojis()
  @most_called 10

  def list_floor(user) do
    user
    |> circles()
    |> where([c], c.home or c.activity_id > ^warm_since())
    |> order_by([c], desc: c.home, desc: c.activity_id)
    |> limit(@floor_size)
    |> Repo.all()
    |> decorate(user)
  end

  def list_circles(user, params) do
    user
    |> circles()
    |> where([c], not c.home)
    |> matching(params["q"])
    |> within(params["topic"])
    |> pinned(params["pinned"])
    |> Page.paginate(params, :activity_id)
    |> Page.update(&decorate(&1, user))
  end

  def fetch_circle(user, id) do
    with {:ok, circle} <- Repo.fetch(circles(user), id),
         do: {:ok, [circle] |> decorate(user) |> hd()}
  end

  def open_circle(user, attrs) do
    with {:ok, origin} <- fetch_origin(user, attrs["origin_id"]),
         changeset = Circle.changeset(%Circle{user_id: user.id, topic: topic_of(origin)}, attrs),
         {:ok, _} <- Ecto.Changeset.apply_action(changeset, :insert),
         :ok <- RateLimiter.hit({:circle, user.id}, 10, :timer.hours(1)),
         {:ok, circle} <- insert_circle(changeset, origin),
         {:ok, circle} <- fetch_circle(user, circle.id) do
      Events.broadcast("floor", "circle.created", %{circle: circle})
      {:ok, circle}
    end
  end

  def pin_circle(id, pinned?) do
    with {:ok, circle} <- Repo.fetch(Circle, id) do
      bump(circle.id, set: [pinned_at: if(pinned?, do: DateTime.utc_now())])
      Events.broadcast("floor", "circle.pinned", %{id: circle.id, pinned: pinned?})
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
      discard(
        from(r in Remark, where: r.circle_id == ^circle.id, select: r.id),
        from(c in Circle, where: c.id == ^circle.id)
      )

      Events.broadcast("floor", "circle.removed", %{id: circle.id})
      Events.broadcast("circle:" <> circle.id, "circle.removed", %{id: circle.id})
    end
  end

  def list_remarks(user, circle_id, params) do
    with {:ok, circle} <- fetch_circle(user, circle_id),
         do:
           {:ok,
            user
            |> remarks(circle.id)
            |> saying(params["q"])
            |> Page.paginate(params)
            |> Page.update(&dress(&1, user))}
  end

  def fetch_remark(user, id) do
    Repo.fetch(
      from(r in Remark,
        where: r.user_id not in subquery(Social.hidden_ids(user.id)),
        preload: [:user, :media]
      ),
      id
    )
  end

  def speak(user, circle_id, attrs) do
    with {:ok, circle} <- fetch_circle(user, circle_id),
         changeset = Remark.changeset(%Remark{user_id: user.id, circle_id: circle.id}, attrs),
         {:ok, remark} <- Ecto.Changeset.apply_action(changeset, :insert),
         {:ok, workout} <- fetch_shared(user, remark.workout_id),
         {:ok, reply_to} <- fetch_reply(user, circle, attrs["reply_to_id"]) do
      insert_remark(user, circle, %{
        remark
        | reply_to: reply_to,
          reply_to_id: reply_to && reply_to.id,
          workout: workout
      })
    end
  end

  def edit_remark(user, id, attrs) do
    mine =
      from r in Remark, where: r.user_id == ^user.id and r.choices == ^[], preload: :media

    with {:ok, remark} <- Repo.fetch(mine, id),
         changeset = Remark.edit_changeset(remark, attrs),
         {:ok, edited} <- Ecto.Changeset.apply_action(changeset, :update) do
      if edited.body != remark.body do
        change = %{body: edited.body, edited_at: DateTime.utc_now()}
        Repo.update_all(from(r in Remark, where: r.id == ^id), set: Map.to_list(change))
        payload = Map.merge(change, %{id: remark.id, user_id: user.id})
        Events.broadcast("circle:" <> remark.circle_id, "remark.edited", payload)
      end

      remark = Repo.one!(from r in remarks(user, remark.circle_id), where: r.id == ^remark.id)
      {:ok, [remark] |> dress(user) |> hd()}
    end
  end

  def react(user, id, emoji, active?) when emoji in @emojis do
    with {:ok, remark} <- fetch_remark(user, id) do
      row = %{
        remark_id: remark.id,
        user_id: user.id,
        emoji: emoji,
        created_at: DateTime.utc_now()
      }

      {changed, _} =
        if active?,
          do: Repo.insert_all(Reaction, [row], on_conflict: :nothing),
          else:
            Repo.delete_all(
              from r in Reaction,
                where: r.remark_id == ^remark.id and r.user_id == ^user.id and r.emoji == ^emoji
            )

      reactions = Map.get(tally([remark.id], user), remark.id, [])

      if changed == 1 do
        Events.broadcast("circle:" <> remark.circle_id, "remark.reacted", %{
          id: remark.id,
          user_id: user.id,
          emoji: emoji,
          active: active?,
          counts: Enum.map(reactions, &Map.take(&1, [:emoji, :count]))
        })
      end

      {:ok, %{id: remark.id, circle_id: remark.circle_id, reactions: reactions}}
    end
  end

  def react(_user, _id, _emoji, _active?), do: {:error, :bad_request}

  def vote(user, id, choice) do
    with {:ok, remark} <- fetch_remark(user, id),
         :ok <- check_choice(remark, choice) do
      set_vote(remark, user, choice)
      votes = [remark.id] |> count_votes(user) |> Map.get(remark.id, remark.votes)
      remark = %{remark | votes: votes}

      Events.broadcast("circle:" <> remark.circle_id, "remark.voted", %{
        id: remark.id,
        counts: Remark.counts(remark)
      })

      {:ok, remark}
    end
  end

  defp check_choice(%{choices: []}, _), do: {:error, :bad_request}
  defp check_choice(_, nil), do: :ok

  defp check_choice(%{choices: choices}, choice)
       when is_integer(choice) and choice >= 0 and choice < length(choices),
       do: :ok

  defp check_choice(_, _), do: {:error, :bad_request}

  defp set_vote(remark, user, nil) do
    Repo.delete_all(from v in Vote, where: v.remark_id == ^remark.id and v.user_id == ^user.id)
  end

  defp set_vote(remark, user, choice) do
    row = %{
      remark_id: remark.id,
      user_id: user.id,
      choice: choice,
      created_at: DateTime.utc_now()
    }

    Repo.insert_all(Vote, [row],
      conflict_target: [:remark_id, :user_id],
      on_conflict: {:replace, [:choice]}
    )
  end

  def mark_read(user, circle_id, remark_id) do
    with {:ok, circle} <- Repo.fetch(circles(user), circle_id),
         {:ok, seen} <- seen(circle, remark_id) do
      row = %{user_id: user.id, circle_id: circle.id, last_read_id: seen}

      Repo.insert_all(Visit, [row],
        conflict_target: [:user_id, :circle_id],
        on_conflict:
          from(v in Visit,
            update: [
              set: [last_read_id: fragment("GREATEST(?, EXCLUDED.last_read_id)", v.last_read_id)]
            ]
          )
      )

      Notifications.mark_circle_read(user, circle.id, seen)
      {:ok, %{circle_id: circle.id, last_read_id: seen}}
    end
  end

  def delete_remark(user, id),
    do: remove_remark(from(r in Remark, where: r.user_id == ^user.id), id)

  def remove_remark(query \\ Remark, id) do
    with {:ok, remark} <- Repo.fetch(query, id) do
      {:ok, _} =
        Repo.transact(fn ->
          deleted = discard(from(r in Remark, where: r.id == ^remark.id, select: r.id))
          bump(remark.circle_id, inc: [remarks_count: -deleted])
          {:ok, deleted}
        end)

      Events.broadcast("circle:" <> remark.circle_id, "remark.deleted", %{id: remark.id})

      Events.broadcast("floor", "remark.deleted", %{id: remark.id, circle_id: remark.circle_id})
    end
  end

  def training?(user) do
    Repo.exists?(
      from w in Workout,
        where: w.user_id == ^user.id and is_nil(w.finished_at) and w.visibility == "public"
    )
  end

  def veil(%Circle{} = circle, hidden) do
    %{
      circle
      | origin: unless_hidden(circle.origin, hidden),
        last_remark: unless_hidden(circle.last_remark, hidden)
    }
  end

  def veil(%Remark{reply_to: %Remark{user_id: author}} = remark, hidden) do
    if author in hidden, do: %{remark | reply_to: nil}, else: remark
  end

  def veil(other, _hidden), do: other

  defp last_remarks(circles, hidden) do
    ids = Enum.map(circles, & &1.id)
    hidden = Enum.to_list(hidden)

    newest =
      from r in Remark,
        where: r.circle_id == parent_as(:circle).id and r.user_id not in ^hidden,
        order_by: [desc: r.id],
        limit: 1

    from(c in Circle,
      as: :circle,
      where: c.id in ^ids,
      inner_lateral_join: r in subquery(newest),
      on: true,
      select: r
    )
    |> Repo.all()
    |> Repo.preload(:user)
    |> Map.new(&{&1.circle_id, &1})
  end

  defp unless_hidden(%Remark{user_id: author} = remark, hidden),
    do: if(author not in hidden, do: remark)

  defp unless_hidden(_, _), do: nil

  defp circles(user) do
    from c in Circle,
      where: is_nil(c.user_id) or c.user_id not in subquery(Social.hidden_ids(user.id)),
      preload: ^@preloads
  end

  defp remarks(user, circle_id) do
    from r in Remark,
      where: r.circle_id == ^circle_id,
      where: r.user_id not in subquery(Social.hidden_ids(user.id)),
      preload: [:user, :media, reply_to: :user, workout: ^shared()]
  end

  defp shared do
    from w in Workout, where: w.visibility == "public", preload: [:user, sets: :exercise]
  end

  defp saying(query, q) when is_binary(q) do
    case String.trim(q) do
      "" -> query
      q -> where(query, [r], fragment("position(lower(?) in lower(?)) > 0", ^q, r.body))
    end
  end

  defp saying(query, _), do: query

  defp matching(query, q) when is_binary(q) do
    case String.trim(q) do
      "" -> query
      q -> where(query, [c], fragment("position(lower(?) in lower(?)) > 0", ^q, c.title))
    end
  end

  defp matching(query, _), do: query

  defp within(query, topic) do
    case Ecto.Type.cast(Circle.__schema__(:type, :topic), topic) do
      {:ok, topic} when topic != nil -> where(query, [c], c.topic == ^topic)
      _ -> query
    end
  end

  defp pinned(query, "true"), do: where(query, [c], not is_nil(c.pinned_at))
  defp pinned(query, _), do: query

  defp topic_of(nil), do: :chat

  defp topic_of(origin),
    do: Repo.one!(from c in Circle, where: c.id == ^origin.circle_id, select: c.topic)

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

    read =
      from(v in Visit,
        where: v.user_id == ^user.id and v.circle_id in ^ids,
        select: {v.circle_id, v.last_read_id}
      )
      |> Repo.all()
      |> Map.new()

    last = last_remarks(circles, hidden)

    Enum.map(circles, fn %{id: id} = circle ->
      circle
      |> Map.merge(%{heat: Map.get(heat, id, 0), last_read_id: read[id], last_remark: last[id]})
      |> veil(hidden)
    end)
  end

  defp dress(remarks, user) do
    hidden = Social.relations(user.id).hidden
    tally = tally(Enum.map(remarks, & &1.id), user)
    votes = count_votes(for(%{choices: [_ | _]} = remark <- remarks, do: remark.id), user)

    Enum.map(remarks, fn remark ->
      reactions = Map.get(tally, remark.id, [])
      votes = Map.get(votes, remark.id, remark.votes)
      veil(%{remark | reactions: reactions, votes: votes}, hidden)
    end)
  end

  defp count_votes([], _user), do: %{}

  defp count_votes(ids, user) do
    Repo.all(
      from v in Vote,
        where: v.remark_id in ^ids,
        group_by: [v.remark_id, v.choice],
        select:
          {v.remark_id, v.choice, count(),
           fragment("bool_or(? = ?)", v.user_id, type(^user.id, Ecto.UUID))}
    )
    |> Enum.group_by(&elem(&1, 0))
    |> Map.new(fn {id, rows} ->
      mine = Enum.find_value(rows, fn {_, choice, _, mine?} -> if mine?, do: choice end)
      {id, %{counts: Map.new(rows, fn {_, choice, count, _} -> {choice, count} end), mine: mine}}
    end)
  end

  defp tally(ids, user) do
    from(r in Reaction,
      where: r.remark_id in ^ids,
      group_by: [r.remark_id, r.emoji],
      order_by: [min(r.created_at), r.emoji],
      select:
        {r.remark_id,
         %{
           emoji: r.emoji,
           count: count(),
           mine: fragment("bool_or(? = ?)", r.user_id, type(^user.id, Ecto.UUID))
         }}
    )
    |> Repo.all()
    |> Enum.group_by(&elem(&1, 0), &elem(&1, 1))
  end

  defp seen(circle, nil), do: {:ok, circle.activity_id}

  defp seen(circle, remark_id) do
    query = from r in Remark, where: r.circle_id == ^circle.id

    with {:ok, remark} <- Repo.fetch(query, remark_id) do
      newer? = Repo.exists?(from r in query, where: r.id > ^remark.id)
      {:ok, if(newer?, do: remark.id, else: max(circle.activity_id, remark.id))}
    end
  end

  defp discard(remarks, target \\ nil) do
    {:ok, deleted} =
      Repo.transact(fn ->
        media_ids = Media.ids_of_remarks(remarks)
        Repo.delete_all(from m in Media.Media, where: m.id in ^media_ids)

        {deleted, _} =
          Repo.delete_all(target || from(r in Remark, where: r.id in subquery(remarks)))

        Media.purge(media_ids)
        {:ok, deleted}
      end)

    deleted
  end

  defp fetch_reply(_user, _circle, nil), do: {:ok, nil}

  defp fetch_reply(user, circle, id) do
    case fetch_remark(user, id) do
      {:ok, %{circle_id: circle_id} = remark} when circle_id == circle.id -> {:ok, remark}
      _ -> {:error, :not_found}
    end
  end

  defp fetch_shared(_user, nil), do: {:ok, nil}
  defp fetch_shared(user, id), do: Repo.fetch(where(shared(), user_id: ^user.id), id)

  defp fetch_origin(_user, nil), do: {:ok, nil}
  defp fetch_origin(user, id), do: fetch_remark(user, id)

  defp parent_of(changeset, nil),
    do: Repo.get_by(Circle, home: true, topic: Ecto.Changeset.get_field(changeset, :topic))

  defp parent_of(_, origin), do: Repo.get(Circle, origin.circle_id)

  defp insert_circle(changeset, origin) do
    id = Ecto.UUID.generate(version: 7, precision: :monotonic)

    Repo.transact(fn ->
      lock_layout()

      parent = parent_of(changeset, origin)
      {x, y} = Layout.place(taken(), parent && {parent.x, parent.y})

      changeset
      |> Ecto.Changeset.change(
        id: id,
        activity_id: id,
        x: x,
        y: y,
        origin_id: origin && origin.id,
        parent_id: parent && parent.id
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

    row =
      Map.take(remark, [
        :id,
        :circle_id,
        :user_id,
        :client_id,
        :body,
        :reply_to_id,
        :choices,
        :workout_id,
        :created_at
      ])

    result =
      Repo.transact(fn ->
        with {1, _} <- Repo.insert_all(Remark, [row], on_conflict: :nothing),
             {:ok, media} <- Media.attach(user, remark.media_ids, {:remark_id, remark.id}) do
          warm(circle, remark)
          {:ok, %{remark | media: media}}
        else
          {0, _} -> {:error, :already_said}
          error -> error
        end
      end)

    case result do
      {:ok, remark} ->
        announce(circle, remark)
        call_out(user, remark)
        {:ok, remark}

      {:error, :already_said} ->
        said =
          from r in remarks(user, circle.id),
            where: r.client_id == ^remark.client_id and r.user_id == ^user.id

        {:ok, [Repo.one!(said)] |> dress(user) |> hd()}

      error ->
        error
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
      user: remark.user,
      body: String.slice(remark.body || "", 0, @preview)
    })
  end

  defp call_out(user, remark) do
    refs = [circle_id: remark.circle_id, remark_id: remark.id]
    answered = remark.reply_to && remark.reply_to.user_id
    if answered, do: Notifications.notify(answered, user, "remark_reply", refs)

    for id <- called(remark.body), id != answered do
      Notifications.notify(id, user, "remark_mention", refs)
    end
  end

  defp called(nil), do: []

  defp called(body) do
    names =
      ~r/(?<![\w@])@(\w{3,30})/
      |> Regex.scan(body, capture: :all_but_first)
      |> List.flatten()
      |> Enum.map(&String.downcase/1)
      |> Enum.uniq()
      |> Enum.take(@most_called)

    Repo.all(from u in User, where: u.username in ^names, select: u.id)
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
