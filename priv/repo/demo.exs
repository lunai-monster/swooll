import Ecto.Query
alias Swooll.{Chat, Feed, Gyms, Media, Repo, Social, Training}
alias Swooll.Accounts.User
alias Swooll.Feed.Post
alias Swooll.Training.{Exercise, Workout, WorkoutSet}

unless Application.get_env(:swooll, :dev_routes), do: raise("demo data is for development only")

Logger.configure(level: :warning)

password = "swooll-demo"

people = [
  {"bia_exemplo", "Bia Souza", "pt-BR", "Agachamento, café e paciência. Perfil de exemplo."},
  {"davi_exemplo", "Davi Rocha", "pt-BR", "Terra toda terça. Perfil de exemplo."},
  {"lena_example", "Lena Fischer", "en", "Pressing towards bodyweight. Example profile."},
  {"mateo_ejemplo", "Mateo Vidal", "es", "Fuerza y cardio, en ese orden. Perfil de ejemplo."},
  {"yara_exemplo", "Yara Lima", "pt-BR",
   "Voltando depois de dois anos parada. Perfil de exemplo."},
  {"sam_example", "Sam Okafor", "en", "Coach. Form first. Example profile."},
  {"caio_exemplo", "Caio Prado", "pt-BR", "Treino às cinco da manhã. Perfil de exemplo."},
  {"ines_ejemplo", "Inés Duarte", "es", "Dominadas o nada. Perfil de ejemplo."}
]

fresh? = not Repo.exists?(from u in User, where: u.username == "bia_exemplo")

users =
  for {username, name, locale, bio} <- people, into: %{} do
    user =
      Repo.get_by(User, username: username) ||
        %User{}
        |> User.registration_changeset(%{
          "username" => username,
          "name" => name,
          "email" => "#{username}@example.com",
          "password" => password,
          "birth_date" => "1994-05-10",
          "accept_terms" => true,
          "locale" => locale,
          "bio" => bio
        })
        |> Ecto.Changeset.put_change(:email_confirmed_at, DateTime.utc_now())
        |> Repo.insert!()

    {username, user}
  end

for {_, user} <- users, not Bcrypt.verify_pass(password, user.password_hash) do
  user |> User.password_changeset(%{"password" => password}) |> Repo.update!()
end

[bia, davi, lena, mateo, yara, sam, caio, ines] = Enum.map(people, &users[elem(&1, 0)])
everyone = [bia, davi, lena, mateo, yara, sam, caio, ines]
exercises = Map.new(Repo.all(Exercise), &{&1.slug, &1.id})
at = fn minutes -> DateTime.add(DateTime.utc_now(), -minutes, :minute) end

touch = fn schema, id, fields ->
  Repo.update_all(from(x in schema, where: x.id == ^id), set: fields)
end

start = fn user, title ->
  {:ok, workout} =
    Training.start_workout(user, %{"title" => title, "visibility" => "public"})

  workout
end

lift = fn user, workout, slug, sets ->
  for {weight, reps} <- sets do
    {:ok, set} =
      Training.add_set(user, workout.id, %{
        "exercise_id" => Map.fetch!(exercises, slug),
        "weight_kg" => weight,
        "reps" => reps
      })

    set
  end
end

train = fn user, title, minutes, groups ->
  workout = start.(user, title)
  sets = Enum.flat_map(groups, fn {slug, sets} -> lift.(user, workout, slug, sets) end)
  {:ok, _} = Training.finish_workout(user, workout.id)

  for {set, index} <- Enum.with_index(sets) do
    touch.(WorkoutSet, set.id, created_at: at.(minutes + 55 - index * 4))
  end

  touch.(Workout, workout.id, started_at: at.(minutes + 60), finished_at: at.(minutes))
  workout
end

photo = fn user, file, alt ->
  path = Path.join([__DIR__, "demo", file])

  {:ok, %{media: media, upload: upload}} =
    Media.create_upload(user, %{
      "content_type" => "image/jpeg",
      "byte_size" => File.stat!(path).size,
      "alt" => alt
    })

  %{status: 200} = Req.put!(upload.url, body: File.read!(path), headers: upload.headers)
  {:ok, _} = Media.complete_upload(user, media.id)

  Enum.reduce_while(1..100, nil, fn _, _ ->
    case Media.fetch(user, media.id) do
      {:ok, %{status: :ready}} ->
        {:halt, media.id}

      {:ok, %{status: :failed} = failed} ->
        raise "photo failed: #{failed.failure}"

      _ ->
        Process.sleep(200)
        {:cont, nil}
    end
  end) || raise "photo took too long"
end

post = fn user, minutes, attrs, fans, comments ->
  {:ok, post} = Feed.create_post(user, Map.put(attrs, "visibility", "public"))
  touch.(Post, post.id, created_at: at.(minutes))
  for fan <- fans, do: {:ok, _} = Feed.respect(fan, post.id)

  for {{author, body}, index} <- Enum.with_index(comments, 1) do
    {:ok, comment} = Feed.create_comment(author, post.id, %{"body" => body})
    touch.(Swooll.Feed.Comment, comment.id, created_at: at.(max(minutes - index * 6, 1)))
  end

  post
end

if fresh? do
  for follower <- everyone, followed <- everyone, follower != followed do
    if :erlang.phash2({follower.username, followed.username}, 10) < 7 do
      :ok = Social.follow(follower, followed)
    end
  end

  gyms =
    for {name, city, region, country} <- [
          {"Galpão da Força (exemplo)", "São Paulo", "SP", "BR"},
          {"Academia Maré (exemplo)", "Recife", "PE", "BR"},
          {"Iron Yard (example)", "Berlin", nil, "DE"},
          {"Club Acero (ejemplo)", "Buenos Aires", nil, "AR"},
          {"Five AM Gym (example)", "Lagos", nil, "NG"}
        ] do
      {:ok, gym} =
        Gyms.create_gym(bia, %{
          "name" => name,
          "city" => city,
          "region" => region,
          "country" => country
        })

      gym
    end

  [galpao, _mare, iron, acero, five] = gyms

  for {user, gym} <- [
        {bia, galpao},
        {davi, galpao},
        {yara, galpao},
        {lena, iron},
        {mateo, acero},
        {sam, five}
      ] do
    {:ok, _} = Gyms.check_in(user, gym.id, %{"visibility" => "public"})
  end

  train.(bia, "Perna leve", 9000, [{"back-squat", [{60, 10}, {90, 6}, {110, 4}]}])
  train.(davi, "Costas", 8800, [{"deadlift", [{100, 8}, {140, 5}, {170, 3}]}])
  train.(lena, "Push day", 8600, [{"overhead-press", [{30, 8}, {40, 5}, {45, 3}]}])
  train.(sam, "Bench", 8500, [{"bench-press", [{60, 10}, {90, 6}, {110, 3}]}])

  post.(
    yara,
    5800,
    %{"body" => "Dois anos parada. Hoje voltei só com a barra vazia, e tudo bem."},
    [bia, davi, sam, caio, ines],
    [
      {bia, "A barra vazia também conta. Bom te ver de volta!"},
      {sam, "Best kind of first day."}
    ]
  )

  dumbbell = photo.(caio, "dumbbell.jpg", "Halter sobre fundo claro")

  post.(
    caio,
    4300,
    %{
      "body" => "Comprei um par para os dias em que a academia fecha cedo.",
      "media_ids" => [dumbbell]
    },
    [yara, mateo],
    [
      {mateo, "¿Cuánto pesa cada una?"}
    ]
  )

  pull =
    train.(davi, "Terra pesado", 2900, [
      {"deadlift", [{100, 6}, {140, 4}, {180, 2}, {190, 1}]},
      {"barbell-row", [{60, 10}, {70, 8}]}
    ])

  post.(
    davi,
    2890,
    %{"body" => "190 saiu. O próximo é 200.", "workout_id" => pull.id},
    [bia, lena, sam, mateo, caio],
    [
      {lena, "That moved fast!"},
      {caio, "Monstro."}
    ]
  )

  post.(
    ines,
    1700,
    %{"body" => "Primera dominada con 20 kg. Grité tanto que me aplaudieron."},
    [mateo, lena, bia],
    [
      {mateo, "¡Lo escuché desde la calle!"}
    ]
  )

  curl = photo.(yara, "curl.jpg", "Mulher treinando com halteres em frente a uma parede branca")

  post.(
    yara,
    1300,
    %{"body" => "Semana três. O braço já não reclama tanto.", "media_ids" => [curl]},
    [bia, ines, caio, sam],
    [
      {ines, "¡Qué bien vas!"}
    ]
  )

  press =
    train.(lena, "Press PR", 700, [
      {"overhead-press", [{30, 8}, {40, 5}, {47.5, 2}, {50, 1}]},
      {"lateral-raise", [{8, 15}, {10, 12}]}
    ])

  post.(
    lena,
    690,
    %{"body" => "50 kg overhead. Took me a year.", "workout_id" => press.id},
    [sam, davi, bia, yara, mateo, ines],
    [
      {sam, "A year well spent."},
      {bia, "Que orgulho!"}
    ]
  )

  post.(
    sam,
    400,
    %{"body" => "Film your last set, not your first. That's where form tells the truth."},
    [lena, davi, caio],
    []
  )

  squat = photo.(bia, "squat.jpg", "Homem com barra nas costas durante o agachamento")

  post.(
    bia,
    150,
    %{"body" => "Meu parceiro de treino descobriu a barra baixa hoje.", "media_ids" => [squat]},
    [davi, yara, caio, lena],
    [
      {davi, "Agora ninguém segura."}
    ]
  )

  post.(caio, 45, %{"body" => "5h10 da manhã. Só eu, a barra e o segurança."}, [bia, sam], [
    {bia, "E eu, dormindo."}
  ])

  {:ok, chat} = Chat.open_conversation(bia, %{"usernames" => [davi.username]})

  for {author, body} <- [
        {bia, "Vai treinar hoje?"},
        {davi, "Às sete. Terra e remada."},
        {bia, "Fechado, levo o giz."}
      ] do
    {:ok, _} = Chat.send_message(author, chat.id, %{"body" => body})
  end
end

for {user, title, slug, sets} <- [
      {bia, "Perna pesada", "back-squat", [{60, 10}, {100, 6}, {120, 4}, {130, 2}]},
      {sam, "Bench day", "bench-press", [{60, 10}, {90, 5}, {105, 3}]},
      {mateo, "Pierna", "leg-press", [{120, 12}, {160, 10}]}
    ] do
  unless Repo.exists?(from w in Workout, where: w.user_id == ^user.id and is_nil(w.finished_at)) do
    workout = start.(user, title)
    lift.(user, workout, slug, sets)
  end
end

old_id = fn time ->
  <<_::48, _::4, a::12, _::2, b::62>> = :crypto.strong_rand_bytes(16)
  Ecto.UUID.cast!(<<DateTime.to_unix(time, :millisecond)::48, 7::4, a::12, 2::2, b::62>>)
end

for {user, title, slug, base, days} <- [
      {bia, "Perna", "back-squat", 60, [1, 3, 5]},
      {davi, "Costas", "deadlift", 90, [2, 4]},
      {lena, "Push", "overhead-press", 25, [1, 4, 6]},
      {sam, "Bench", "bench-press", 55, [2, 5]}
    ] do
  finished = from w in Workout, where: w.user_id == ^user.id and not is_nil(w.finished_at)

  touch.(User, user.id, created_at: at.(200 * 1440))

  if Repo.aggregate(finished, :count) < 15 do
    for back <- 170..8//-1,
        Date.day_of_week(Date.add(Date.utc_today(), -back)) in days,
        rem(back, 11) > 1 do
      begun = at.(back * 1440)

      workout =
        Repo.insert!(%Workout{
          id: old_id.(begun),
          user_id: user.id,
          title: title,
          visibility: "public",
          started_at: begun,
          finished_at: DateTime.add(begun, 55, :minute)
        })

      for index <- 0..(2 + rem(back, 3)) do
        time = DateTime.add(begun, index * 6, :minute)

        Repo.insert!(%WorkoutSet{
          id: old_id.(time),
          workout_id: workout.id,
          user_id: user.id,
          exercise_id: Map.fetch!(exercises, slug),
          weight_kg: Decimal.new(base + index * 5 + div(170 - back, 20)),
          reps: 10 - index,
          created_at: time
        })
      end
    end
  end
end

unless Repo.exists?(from c in Swooll.Floor.Circle, where: c.user_id == ^bia.id) do
  open = fn user, title, topic, origin ->
    {:ok, circle} =
      Swooll.Floor.open_circle(user, %{
        "title" => title,
        "topic" => topic,
        "origin_id" => origin && origin.id
      })

    circle
  end

  talk = fn circle, lines ->
    for {user, body} <- lines do
      {:ok, remark} = Swooll.Floor.speak(user, circle.id, %{"body" => body})
      remark
    end
  end

  squat = open.(bia, "Agachar todo dia funciona?", "training", nil)

  [_, _, knee | _] =
    talk.(squat, [
      {bia, "Estou na terceira semana, sempre leve. **Hoje saiu 80kg x 5** sem sofrer."},
      {davi, "Fiz um ciclo assim. O segredo foi nunca chegar na falha."},
      {yara, "E o joelho de vocês, aguenta?"},
      {bia, "O meu melhorou quando comecei a aquecer o quadril antes."}
    ])

  open.(yara, "Joelho: o que ajudou você", "recovery", knee)
  |> talk.([
    {yara, "Vim da outra roda. Contem o que funcionou de verdade."},
    {sam, "Slow eccentrics. Three seconds down, every rep."}
  ])

  open.(caio, "Quem treina às cinco da manhã", "chat", nil)
  |> talk.([
    {caio, "Presente. Café, meia banana e vamos."},
    {ines, "Yo no puedo antes de las siete, respeto total."}
  ])

  open.(lena, "First bodyweight bench", "progress", nil)
  |> talk.([
    {lena, "Got 57.5kg x 3 today. Bodyweight is 61."},
    {sam, "You're one good month away."}
  ])

  open.(ines, "Dominadas: de cero a una", "start", nil)
  |> talk.([
    {ines, "Negativas lentas y colgarse cada día."},
    {mateo, "Con banda también, pero cambia de banda cada dos semanas."}
  ])

  open.(davi, "Terra convencional ou sumô?", "technique", nil)
  |> talk.([
    {davi, "Convencional desde sempre, mas o sumô salvou minha lombar."}
  ])

  open.(mateo, "Música para el último set", "chat", nil)
end

homes =
  Repo.all(from c in Swooll.Floor.Circle, where: c.home, select: {c.topic, c.id}) |> Map.new()

spoken? =
  Repo.exists?(
    from r in Swooll.Floor.Remark,
      join: c in Swooll.Floor.Circle,
      on: c.id == r.circle_id,
      where: c.home and r.user_id == ^bia.id
  )

unless spoken? do
  say = fn topic, user, body, reply_to ->
    {:ok, remark} =
      Swooll.Floor.speak(user, homes[topic], %{
        "body" => body,
        "reply_to_id" => reply_to && reply_to.id
      })

    remark
  end

  cheer = fn remark, emoji, people ->
    for person <- people, do: {:ok, _} = Swooll.Floor.react(person, remark.id, emoji, true)
  end

  say.(:chat, caio, "Hoje é playlist de rock antigo. Sem discussão.", nil)
  song = say.(:chat, mateo, "Yo pongo cumbia para el cardio y se pasa volando.", nil)
  cheer.(song, "😂", [bia, caio, lena])
  say.(:chat, lena, "Podcast on leg day. Don't judge me.", song)
  plan = "Quatro dias: dois de perna, dois de cima. **Quarta é sagrada**, descanso."
  week = say.(:training, bia, plan, nil)
  cheer.(week, "🔥", [davi, yara, caio])
  cheer.(week, "💪", [ines])
  say.(:training, davi, "Aqui são três, corpo todo. Faço 100kg x 5 no terra e vou feliz.", nil)
  say.(:training, yara, "Dá para progredir com dois de perna?", week)
  say.(:training, bia, "Dá! Um pesado e um leve.", nil)
  say.(:training, bia, "O leve é quase só técnica, saio de lá inteira.", nil)
  plate = say.(:nutrition, yara, "Arroz, feijão, ovo e couve. O clássico não falha.", nil)
  cheer.(plate, "🔥", [bia, mateo])
  say.(:nutrition, sam, "Oats, yogurt and way too much peanut butter.", nil)
  say.(:recovery, ines, "Siete horas por fin. Se nota en todo.", nil)
  say.(:gear, sam, "Chalk, tape and a spare shirt.", nil)
end

IO.puts("demo ready: #{Repo.aggregate(Post, :count)} posts")
