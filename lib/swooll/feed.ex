defmodule Swooll.Feed do
  import Ecto.Query
  alias Swooll.{Events, Media, Notifications, Page, Repo, Social}
  alias Swooll.Feed.{Comment, Post, Respect}
  alias Swooll.Training.Workout

  @preloads [:user, :media, workout: [:user, sets: :exercise]]

  def home(viewer, params) do
    from(p in Post,
      where: p.user_id == ^viewer.id or p.user_id in subquery(Social.following_ids(viewer.id))
    )
    |> list_posts(viewer, params)
  end

  def explore(viewer, params) do
    list_posts(from(p in Post, where: p.visibility == "public"), viewer, params)
  end

  def user_posts(viewer, user, params) do
    list_posts(from(p in Post, where: p.user_id == ^user.id), viewer, params)
  end

  def fetch_post(viewer, id) do
    with {:ok, post} <- fetch_visible(viewer, id) do
      {:ok, post |> Repo.preload(@preloads) |> List.wrap() |> decorate(viewer) |> hd()}
    end
  end

  def create_post(user, attrs) do
    changeset = Post.changeset(%Post{user_id: user.id}, attrs)

    with :ok <- check_workout(user, Ecto.Changeset.get_field(changeset, :workout_id)),
         {:ok, post} <- insert_post(user, changeset) do
      post = Repo.preload(post, @preloads)
      Events.broadcast("author:" <> user.id, "post.created", %{post: post})
      {:ok, post}
    end
  end

  def update_post(user, id, attrs) do
    query = from p in Post, where: p.user_id == ^user.id, preload: :media

    with {:ok, post} <- Repo.fetch(query, id),
         {:ok, _} <- post |> Post.edit_changeset(attrs) |> Repo.update(),
         {:ok, post} <- fetch_post(user, id) do
      Events.broadcast("post:" <> post.id, "post.updated", %{post: post})
      Events.broadcast("author:" <> post.user_id, "post.updated", %{post: post})
      {:ok, post}
    end
  end

  def delete_post(user, id), do: remove_post(from(p in Post, where: p.user_id == ^user.id), id)

  def remove_post(query \\ Post, id) do
    with {:ok, post} <- Repo.fetch(query, id) do
      {:ok, _} =
        Repo.transact(fn ->
          media_ids = Media.ids_of_post(post.id)
          Repo.delete_all(from m in Media.Media, where: m.id in ^media_ids)
          Repo.delete_all(from p in Post, where: p.id == ^post.id)
          {:ok, Media.purge(media_ids)}
        end)

      Events.broadcast("post:" <> post.id, "post.deleted", %{id: post.id})
      Events.broadcast("author:" <> post.user_id, "post.deleted", %{id: post.id})
      :ok
    end
  end

  def respect(user, post_id) do
    with {:ok, post} <- fetch_visible(user, post_id) do
      row = %{
        id: Ecto.UUID.generate(version: 7, precision: :monotonic),
        post_id: post.id,
        user_id: user.id,
        created_at: DateTime.utc_now()
      }

      {inserted, _} = Repo.insert_all(Respect, [row], on_conflict: :nothing)

      if inserted == 1 do
        Notifications.notify(post.user_id, user, "respect", post_id: post.id)
      end

      {:ok, announce_respects(post, user, true, inserted)}
    end
  end

  def unrespect(user, post_id) do
    with {:ok, post} <- fetch_visible(user, post_id) do
      {deleted, _} =
        Repo.delete_all(from r in Respect, where: r.post_id == ^post.id and r.user_id == ^user.id)

      {:ok, announce_respects(post, user, false, deleted)}
    end
  end

  defp announce_respects(post, user, active, changed) do
    count = Repo.aggregate(from(r in Respect, where: r.post_id == ^post.id), :count)

    if changed > 0 do
      Events.broadcast("post:" <> post.id, "post.respected", %{
        post_id: post.id,
        respects_count: count,
        active: active,
        user: user
      })
    end

    %{respects_count: count, respected_by_me: active}
  end

  def list_comments(viewer, post_id, params) do
    with {:ok, post} <- fetch_visible(viewer, post_id) do
      page =
        from(c in Comment,
          where: c.post_id == ^post.id,
          where: c.user_id not in subquery(Social.hidden_ids(viewer.id)),
          preload: :user
        )
        |> Page.paginate(params)

      {:ok, page}
    end
  end

  def create_comment(user, post_id, attrs) do
    with {:ok, post} <- fetch_visible(user, post_id),
         {:ok, comment} <-
           %Comment{user_id: user.id, post_id: post.id}
           |> Comment.changeset(attrs)
           |> Repo.insert() do
      comment = %{comment | user: user}

      Events.broadcast("post:" <> post.id, "comment.created", %{
        comment: comment,
        comments_count: count_comments(post.id)
      })

      Notifications.notify(post.user_id, user, "comment",
        post_id: post.id,
        comment_id: comment.id
      )

      {:ok, comment}
    end
  end

  def fetch_comment(viewer, id) do
    query = from c in Comment, where: c.user_id not in subquery(Social.hidden_ids(viewer.id))

    with {:ok, comment} <- Repo.fetch(query, id),
         {:ok, _} <- fetch_visible(viewer, comment.post_id),
         do: {:ok, comment}
  end

  def delete_comment(user, id) do
    query =
      from c in Comment,
        join: p in assoc(c, :post),
        where: c.user_id == ^user.id or p.user_id == ^user.id

    remove_comment(query, id)
  end

  def remove_comment(query \\ Comment, id) do
    with {:ok, comment} <- Repo.fetch(query, id) do
      Repo.delete_all(from c in Comment, where: c.id == ^comment.id)

      Events.broadcast("post:" <> comment.post_id, "comment.deleted", %{
        id: comment.id,
        comments_count: count_comments(comment.post_id)
      })

      :ok
    end
  end

  defp count_comments(post_id),
    do: Repo.aggregate(from(c in Comment, where: c.post_id == ^post_id), :count)

  defp insert_post(user, changeset) do
    Repo.transact(fn ->
      with {:ok, post} <- Repo.insert(changeset),
           {:ok, _} <- Media.attach(user, post.media_ids, {:post_id, post.id}),
           do: {:ok, post}
    end)
  end

  defp fetch_visible(viewer, id), do: Post |> Social.visible(viewer) |> Repo.fetch(id)

  defp list_posts(query, viewer, params) do
    query
    |> Social.visible(viewer)
    |> preload(^@preloads)
    |> Page.paginate(params)
    |> Page.update(&decorate(&1, viewer))
  end

  defp decorate(posts, viewer) do
    ids = Enum.map(posts, & &1.id)
    respects = count_by_post(Respect, ids)
    comments = count_by_post(Comment, ids)

    mine =
      from(r in Respect, where: r.post_id in ^ids and r.user_id == ^viewer.id, select: r.post_id)
      |> Repo.all()
      |> MapSet.new()

    Enum.map(posts, fn post ->
      %{
        post
        | respects_count: Map.get(respects, post.id, 0),
          comments_count: Map.get(comments, post.id, 0),
          respected_by_me: post.id in mine
      }
    end)
  end

  defp count_by_post(schema, ids) do
    from(x in schema, where: x.post_id in ^ids, group_by: x.post_id, select: {x.post_id, count()})
    |> Repo.all()
    |> Map.new()
  end

  defp check_workout(_user, nil), do: :ok

  defp check_workout(user, id) do
    case Repo.get_by(Workout, id: id, user_id: user.id) do
      nil -> {:error, :not_found}
      %{finished_at: nil} -> {:error, :workout_not_finished}
      _ -> :ok
    end
  end
end
