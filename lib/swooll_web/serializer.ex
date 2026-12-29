defmodule SwoollWeb.Serializer do
  alias Swooll.Accounts.User
  alias Swooll.{Locale, Units}
  alias Swooll.Chat.{Conversation, Message}
  alias Swooll.Exports.Export
  alias Swooll.Feed.{Comment, Post}
  alias Swooll.Floor.{Circle, Remark}
  alias Swooll.Gyms.{Checkin, Gym}
  alias Swooll.Media.Media
  alias Swooll.Moderation.Report
  alias Swooll.Notifications.Notification
  alias Swooll.Training.{Exercise, Workout, WorkoutSet}

  def changes(%Post{} = p), do: Map.take(p, [:id, :body, :visibility, :edited_at])

  def render(list) when is_list(list), do: Enum.map(list, &render/1)

  def render(%User{} = u) do
    u
    |> Map.take([:id, :username, :name])
    |> Map.put(:avatar_url, Swooll.Media.thumbnail_url(u.avatar_media_id))
  end

  def render(%Media{} = m) do
    m
    |> Map.take([:id, :kind, :status, :alt, :width, :height, :duration_ms, :failure, :created_at])
    |> Map.merge(%{url: Swooll.Media.url(m), thumbnail_url: Swooll.Media.thumbnail_url(m)})
  end

  def render(%Post{} = p) do
    p
    |> Map.take([
      :id,
      :body,
      :visibility,
      :respects_count,
      :comments_count,
      :respected_by_me,
      :created_at,
      :edited_at
    ])
    |> Map.merge(%{user: render(p.user), workout: render(p.workout), media: render(p.media)})
  end

  def render(%Comment{} = c) do
    c |> Map.take([:id, :post_id, :body, :created_at]) |> Map.put(:user, render(c.user))
  end

  def render(%Exercise{} = e) do
    e
    |> Map.take([:id, :slug, :muscle_group, :equipment])
    |> Map.put(:name, Locale.pick(e.names, Locale.current()))
  end

  def render(%Workout{} = w) do
    volume =
      Enum.reduce(w.sets, Decimal.new(0), &Decimal.add(&2, Decimal.mult(&1.weight_kg, &1.reps)))

    w
    |> Map.take([:id, :title, :visibility, :started_at, :finished_at])
    |> Map.merge(%{
      live: is_nil(w.finished_at),
      user: render(w.user),
      sets: render(w.sets),
      sets_count: length(w.sets),
      volume_kg: Units.to_float(volume),
      volume_lb: Units.to_float(Units.kg_to_lb(volume))
    })
  end

  def render(%WorkoutSet{} = s) do
    s
    |> Map.take([:id, :workout_id, :client_id, :reps, :rpe, :is_pr, :created_at])
    |> Map.merge(%{
      weight_kg: Units.to_float(s.weight_kg),
      weight_lb: Units.to_float(Units.kg_to_lb(s.weight_kg)),
      exercise: render(s.exercise)
    })
  end

  def render(%Gym{} = g), do: Map.take(g, [:id, :name, :city, :region, :country, :active_count])

  def render(%Checkin{} = c) do
    c
    |> Map.take([:id, :visibility, :created_at, :expires_at])
    |> Map.merge(%{user: render(c.user), gym: gym_summary(c.gym)})
  end

  def render(%Conversation{} = c) do
    participants =
      Enum.map(c.participants, fn p ->
        p.user |> render() |> Map.put(:last_read_message_id, p.last_read_message_id)
      end)

    c
    |> Map.take([:id, :kind, :title, :unread_count, :created_at])
    |> Map.merge(%{participants: participants, last_message: render(c.last_message)})
  end

  def render(%Message{} = m) do
    m
    |> Map.take([:id, :conversation_id, :client_id, :body, :created_at])
    |> Map.merge(%{user: render(m.user), media: render(m.media)})
  end

  def render(%Circle{} = c) do
    c
    |> Map.take([
      :id,
      :title,
      :topic,
      :home,
      :x,
      :y,
      :parent_id,
      :activity_id,
      :remarks_count,
      :heat,
      :last_read_id,
      :created_at
    ])
    |> Map.merge(%{
      user: render(c.user),
      origin: quoted(c.origin),
      last_remark: quoted(c.last_remark),
      pinned: c.pinned_at != nil
    })
  end

  def render(%Remark{} = r) do
    r
    |> Map.take([:id, :circle_id, :client_id, :body, :reactions, :edited_at, :created_at])
    |> Map.merge(%{
      user: render(r.user),
      media: render(r.media),
      reply_to_id: r.reply_to_id,
      reply_to: quoted(r.reply_to),
      workout: shared(r.workout),
      poll: poll(r)
    })
  end

  def render(%Notification{} = n) do
    n
    |> Map.take([
      :id,
      :kind,
      :post_id,
      :comment_id,
      :circle_id,
      :remark_id,
      :read_at,
      :created_at
    ])
    |> Map.put(:actor, render(n.actor))
  end

  def render(%Report{} = r) do
    r
    |> Map.take([
      :id,
      :target_kind,
      :target_id,
      :reason,
      :details,
      :status,
      :resolution,
      :note,
      :created_at,
      :resolved_at
    ])
    |> Map.merge(%{
      snapshot: snapshot(r.snapshot),
      reporter: render(r.reporter),
      target_user: render(r.target_user),
      resolved_by: render(r.resolved_by)
    })
  end

  def render(%Export{} = e) do
    e
    |> Map.take([:id, :status, :created_at, :expires_at])
    |> Map.put(:url, Swooll.Exports.url(e))
  end

  def render(%_{} = other), do: other
  def render(%{} = map), do: Map.new(map, fn {k, v} -> {k, render(v)} end)
  def render(other), do: other

  def account(%User{} = u),
    do:
      u
      |> render()
      |> Map.merge(Map.take(u, [:email, :bio, :locale, :unit_system, :birth_date, :created_at]))
      |> Map.merge(%{
        email_confirmed: u.email_confirmed_at != nil,
        role: u.role,
        terms_accepted: User.terms_current?(u)
      })

  def profile(%User{} = u, stats) do
    u |> render() |> Map.merge(Map.take(u, [:bio, :created_at])) |> Map.merge(stats)
  end

  def receipt(%Report{} = r),
    do: Map.take(r, [:id, :target_kind, :target_id, :reason, :details, :status, :created_at])

  defp shared(%Workout{} = w), do: render(w)
  defp shared(_), do: nil

  def poll(%Remark{choices: []}), do: nil

  def poll(%Remark{} = r),
    do: %{choices: r.choices, counts: Remark.counts(r), mine: r.votes.mine}

  defp quoted(%Remark{} = r),
    do: r |> Map.take([:id, :circle_id, :body]) |> Map.put(:user, render(r.user))

  defp quoted(_), do: nil

  defp snapshot(%{"media" => media} = snapshot) do
    urls =
      Enum.map(media, fn %{"id" => id, "kind" => kind} ->
        item = %Media{id: id, kind: String.to_existing_atom(kind), status: :ready}
        %{id: id, kind: kind, url: Swooll.Media.url(item)}
      end)

    %{snapshot | "media" => urls}
  end

  defp snapshot(snapshot), do: snapshot

  defp gym_summary(gym), do: Map.take(gym, [:id, :name, :city, :region, :country])
end
