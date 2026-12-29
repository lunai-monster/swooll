defmodule Swooll.Moderation do
  import Ecto.Query
  alias Swooll.{Accounts, Chat, Events, Feed, Floor, Gyms, Page, RateLimiter, Repo}
  alias Swooll.Accounts.User
  alias Swooll.Moderation.{Decision, Report}

  @preloads [:reporter, :target_user, :resolved_by]

  def report(user, attrs) do
    changeset = Report.changeset(%Report{reporter_id: user.id}, attrs)

    with {:ok, draft} <- Ecto.Changeset.apply_action(changeset, :insert),
         :ok <- RateLimiter.hit({:report, user.id}, 30, :timer.hours(1)),
         {:ok, owner_id, snapshot} <- find_target(user, draft.target_kind, draft.target_id),
         :ok <- check_not_self(user, owner_id) do
      changeset
      |> Ecto.Changeset.change(target_user_id: owner_id, snapshot: snapshot)
      |> insert_report(user, draft)
    end
  end

  def list_reports(params) do
    status = if params["status"] == "resolved", do: :resolved, else: :open

    from(r in Report, where: r.status == ^status, preload: ^@preloads) |> Page.paginate(params)
  end

  def fetch_report(id), do: Repo.fetch(from(r in Report, preload: ^@preloads), id)

  def resolve(moderator, id, attrs) do
    with {:ok, decision} <- Decision.parse(attrs),
         {:ok, report} <- fetch_report(id),
         :ok <- check_open(report),
         :ok <- check_allowed(moderator, report, decision),
         {:ok, revoked} <- act(report, decision) do
      close(moderator, report, decision)
      {:ok, report} = fetch_report(id)
      {:ok, report, revoked}
    end
  end

  def reinstate(username) do
    case Repo.get_by(User, username: String.downcase(username)) do
      nil -> {:error, :not_found}
      user -> Accounts.reinstate(user)
    end
  end

  defp insert_report(changeset, user, draft) do
    case Repo.insert(changeset) do
      {:ok, report} ->
        report = Repo.preload(report, @preloads)
        Events.broadcast("moderation", "report.created", %{report: report})
        {:ok, report}

      {:error, %{errors: [target_id: _]}} ->
        {:ok,
         Repo.one!(
           from r in open_reports(draft), where: r.reporter_id == ^user.id, preload: ^@preloads
         )}

      error ->
        error
    end
  end

  defp find_target(user, :post, id) do
    with {:ok, post} <- Feed.fetch_post(user, id) do
      {:ok, post.user_id, %{"body" => post.body, "media" => evidence(post.media)}}
    end
  end

  defp find_target(user, :comment, id) do
    with {:ok, comment} <- Feed.fetch_comment(user, id),
         do: {:ok, comment.user_id, %{"body" => comment.body}}
  end

  defp find_target(user, :message, id) do
    with {:ok, message} <- Chat.fetch_message(user, id) do
      {:ok, message.user_id, %{"body" => message.body, "media" => evidence(message.media)}}
    end
  end

  defp find_target(user, :circle, id) do
    with {:ok, %{user_id: owner_id} = circle} when owner_id != nil <- Floor.fetch_circle(user, id) do
      {:ok, owner_id, %{"body" => circle.title}}
    else
      {:ok, _ownerless} -> {:error, :not_found}
      error -> error
    end
  end

  defp find_target(user, :remark, id) do
    with {:ok, remark} <- Floor.fetch_remark(user, id),
         do: {:ok, remark.user_id, %{"body" => words(remark), "media" => evidence(remark.media)}}
  end

  defp find_target(_user, :user, id) do
    with {:ok, target} <- Repo.fetch(User, id) do
      snapshot = %{"username" => target.username, "name" => target.name, "bio" => target.bio}
      {:ok, target.id, snapshot}
    end
  end

  defp evidence(media), do: Enum.map(media, &%{"id" => &1.id, "kind" => to_string(&1.kind)})

  defp check_not_self(%{id: id}, id), do: {:error, :cannot_target_self}
  defp check_not_self(_, _), do: :ok

  defp check_open(%{status: :open}), do: :ok
  defp check_open(_), do: {:error, :report_resolved}

  defp check_allowed(%{id: id}, %{target_user_id: id}, _), do: {:error, :forbidden}

  defp check_allowed(_, %{target_user: %{role: :moderator}}, %{action: :suspend_user}),
    do: {:error, :forbidden}

  defp check_allowed(_, %{target_kind: :user}, %{action: :remove_content}),
    do: {:error, :nothing_to_remove}

  defp check_allowed(_, _, _), do: :ok

  defp act(_report, %{action: :dismiss}), do: {:ok, []}

  defp act(report, %{action: :remove_content}) do
    case remove(report.target_kind, report.target_id) do
      :ok -> {:ok, []}
      {:error, :not_found} -> {:ok, []}
    end
  end

  defp act(report, %{action: :suspend_user} = decision) do
    with {:ok, revoked} <-
           Accounts.suspend(report.target_user, Decision.suspended_until(decision)) do
      Gyms.check_out(report.target_user)
      {:ok, revoked}
    end
  end

  defp remove(:post, id), do: Feed.remove_post(id)
  defp remove(:comment, id), do: Feed.remove_comment(id)
  defp remove(:message, id), do: Chat.remove_message(id)
  defp remove(:circle, id), do: Floor.remove_circle(id)
  defp remove(:remark, id), do: Floor.remove_remark(id)

  defp words(%{choices: []} = remark), do: remark.body
  defp words(remark), do: Enum.join([remark.body | remark.choices], "\n– ")

  defp close(moderator, report, decision) do
    Repo.update_all(open_reports(report),
      set: [
        status: :resolved,
        resolution: decision.action,
        note: decision.note,
        resolved_by_id: moderator.id,
        resolved_at: DateTime.utc_now()
      ]
    )

    Events.broadcast("moderation", "report.resolved", %{
      target_kind: report.target_kind,
      target_id: report.target_id,
      resolution: decision.action
    })
  end

  defp open_reports(%{target_kind: kind, target_id: id}) do
    from r in Report,
      where: r.target_kind == ^kind and r.target_id == ^id and r.status == :open
  end
end
