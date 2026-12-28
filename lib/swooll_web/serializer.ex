defmodule SwoollWeb.Serializer do
  @moduledoc """
  The public representation of each resource, shared by REST and events.

  `render/1` walks maps and lists, so an event payload may contain structs.
  """

  alias Swooll.Accounts.User
  alias Swooll.{Locale, Units}
  alias Swooll.Chat.{Conversation, Message}
  alias Swooll.Feed.{Comment, Post}
  alias Swooll.Gyms.{Checkin, Gym}
  alias Swooll.Media.Media
  alias Swooll.Notifications.Notification
  alias Swooll.Training.{Exercise, Workout, WorkoutSet}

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
      :created_at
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
    |> Map.put(:user, render(m.user))
  end

  def render(%Notification{} = n) do
    n
    |> Map.take([:id, :kind, :post_id, :comment_id, :read_at, :created_at])
    |> Map.put(:actor, render(n.actor))
  end

  def render(%_{} = other), do: other
  def render(%{} = map), do: Map.new(map, fn {k, v} -> {k, render(v)} end)
  def render(other), do: other

  @doc "The person's own account, including private fields."
  def account(%User{} = u),
    do:
      u |> render() |> Map.merge(Map.take(u, [:email, :bio, :locale, :unit_system, :created_at]))

  def profile(%User{} = u, stats) do
    u |> render() |> Map.merge(Map.take(u, [:bio, :created_at])) |> Map.merge(stats)
  end

  defp gym_summary(gym), do: Map.take(gym, [:id, :name, :city, :region, :country])
end
