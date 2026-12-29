defmodule Swooll.Fixtures do
  alias Swooll.{Accounts, Chat, Feed, Gyms, Repo, Social, Training}

  @password "test-password"
  def password, do: @password

  def user(username) do
    {user, _token} = user_with_token(username)
    user
  end

  def user_with_token(username) do
    {:ok, result} =
      Accounts.register(%{
        "username" => username,
        "email" => "#{username}@example.com",
        "name" => String.capitalize(username),
        "password" => @password,
        "birth_date" => "1995-03-15",
        "accept_terms" => true
      })

    result
  end

  def follow(a, b), do: :ok = Social.follow(a, b)

  def exercise(slug \\ "bench-press") do
    Repo.insert!(%Training.Exercise{
      slug: slug,
      names: %{"en" => "Bench press", "pt-BR" => "Supino reto", "es" => "Press de banca"},
      muscle_group: "chest",
      equipment: "barbell"
    })
  end

  def workout(user, attrs \\ %{}) do
    {:ok, workout} = Training.start_workout(user, Map.merge(%{"title" => "Treino A"}, attrs))
    workout
  end

  def set(user, workout, exercise, weight, attrs \\ %{}) do
    attrs = Map.merge(%{"exercise_id" => exercise.id, "weight_kg" => weight, "reps" => 5}, attrs)
    {:ok, set} = Training.add_set(user, workout.id, attrs)
    set
  end

  def post(user, attrs \\ %{}) do
    {:ok, post} = Feed.create_post(user, Map.merge(%{"body" => "No pain, no gain"}, attrs))
    post
  end

  def gym(user) do
    {:ok, gym} =
      Gyms.create_gym(user, %{"name" => "Iron House", "city" => "São Paulo", "country" => "br"})

    gym
  end

  def conversation(user, others, attrs \\ %{}) do
    attrs = Map.put(attrs, "usernames", Enum.map(others, & &1.username))
    {:ok, conversation} = Chat.open_conversation(user, attrs)
    conversation
  end
end
