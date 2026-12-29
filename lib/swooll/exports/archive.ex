defmodule Swooll.Exports.Archive do
  import Ecto.Query
  alias Swooll.Accounts.{Session, User}
  alias Swooll.Chat.{Message, Participant}
  alias Swooll.Feed.{Comment, Post, Respect}
  alias Swooll.Floor.{Circle, Remark}
  alias Swooll.Gyms.{Checkin, Gym}
  alias Swooll.Media
  alias Swooll.Moderation.Report
  alias Swooll.Notifications.Notification
  alias Swooll.Repo
  alias Swooll.Social.{Block, Follow}
  alias Swooll.Training.Workout

  def collect(%User{} = user, link_ttl) do
    %{
      exported_at: DateTime.utc_now(),
      account: account(user),
      sessions: owned(Session, user, [:created_at, :expires_at]),
      following: usernames(Follow, :follower_id, :followed_id, user),
      followers: usernames(Follow, :followed_id, :follower_id, user),
      blocked: usernames(Block, :blocker_id, :blocked_id, user),
      posts: owned(Post, user, [:id, :body, :visibility, :workout_id, :created_at]),
      comments: owned(Comment, user, [:id, :post_id, :body, :created_at]),
      respects: owned(Respect, user, [:post_id, :created_at]),
      workouts: workouts(user),
      gyms: rows(from(g in Gym, where: g.created_by_id == ^user.id), gym_fields()),
      checkins: owned(Checkin, user, [:gym_id, :visibility, :created_at, :ended_at]),
      conversations: conversations(user),
      messages: owned(Message, user, [:id, :conversation_id, :body, :created_at]),
      circles: owned(Circle, user, [:id, :title, :created_at]),
      remarks: owned(Remark, user, [:id, :circle_id, :body, :choices, :workout_id, :created_at]),
      votes: votes(user),
      notifications:
        owned(Notification, user, [:kind, :post_id, :remark_id, :read_at, :created_at]),
      reports: reports(user),
      media: media(user, link_ttl)
    }
  end

  defp account(user) do
    Map.take(user, [
      :id,
      :username,
      :email,
      :email_confirmed_at,
      :name,
      :bio,
      :birth_date,
      :locale,
      :unit_system,
      :role,
      :terms_version,
      :terms_accepted_at,
      :created_at
    ])
  end

  defp gym_fields, do: [:id, :name, :city, :region, :country, :created_at]

  defp owned(schema, user, fields),
    do: rows(from(x in schema, where: x.user_id == ^user.id), fields)

  defp rows(query, fields) do
    Repo.all(from x in query, order_by: [asc: x.id], select: map(x, ^fields))
  end

  defp votes(user) do
    Repo.all(
      from v in Swooll.Floor.Vote,
        where: v.user_id == ^user.id,
        order_by: v.created_at,
        select: map(v, [:remark_id, :choice, :created_at])
    )
  end

  defp usernames(schema, mine, theirs, user) do
    Repo.all(
      from x in schema,
        join: u in User,
        on: u.id == field(x, ^theirs),
        where: field(x, ^mine) == ^user.id,
        order_by: u.username,
        select: u.username
    )
  end

  defp workouts(user) do
    from(w in Workout,
      where: w.user_id == ^user.id,
      order_by: [asc: w.id],
      preload: [sets: :exercise]
    )
    |> Repo.all()
    |> Enum.map(fn workout ->
      sets =
        for set <- workout.sets do
          set
          |> Map.take([:weight_kg, :reps, :rpe, :is_pr, :created_at])
          |> Map.put(:exercise, set.exercise.slug)
        end

      workout
      |> Map.take([:id, :title, :visibility, :started_at, :finished_at])
      |> Map.put(:sets, sets)
    end)
  end

  defp conversations(user) do
    Repo.all(
      from p in Participant,
        join: c in assoc(p, :conversation),
        where: p.user_id == ^user.id,
        order_by: [asc: c.id],
        select: %{id: c.id, kind: c.kind, title: c.title, joined_at: p.created_at}
    )
  end

  defp reports(user) do
    query = from r in Report, where: r.reporter_id == ^user.id
    rows(query, [:target_kind, :target_id, :reason, :details, :status, :created_at])
  end

  defp media(user, link_ttl) do
    from(m in Media.Media, where: m.user_id == ^user.id, order_by: [asc: m.id])
    |> Repo.all()
    |> Enum.map(fn item ->
      item
      |> Map.take([:id, :kind, :alt, :post_id, :message_id, :created_at])
      |> Map.put(:url, Media.url(item, link_ttl))
    end)
  end
end
