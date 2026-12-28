defmodule Swooll.ModerationTest do
  use Swooll.DataCase
  import Swooll.Fixtures
  alias Swooll.{Accounts, Chat, Feed, Moderation, Social}

  setup do
    user("mod")
    {:ok, mod} = Accounts.set_role("mod", :moderator)
    %{ana: user("ana"), bia: user("bia"), mod: mod}
  end

  defp report(user, kind, id, reason \\ "spam") do
    Moderation.report(user, %{"target_kind" => kind, "target_id" => id, "reason" => reason})
  end

  test "reporting twice keeps a single open report", %{ana: ana, bia: bia} do
    post = post(ana)
    {:ok, first} = report(bia, "post", post.id)
    {:ok, second} = report(bia, "post", post.id)
    assert first.id == second.id
    assert first.target_user_id == ana.id
    assert first.snapshot["body"] == post.body
  end

  test "only what the person can see may be reported, never themselves", ctx do
    private = post(ctx.ana, %{"visibility" => "private"})
    assert {:error, :not_found} = report(ctx.bia, "post", private.id)
    assert {:error, :cannot_target_self} = report(ctx.ana, "post", private.id)
    assert {:error, :cannot_target_self} = report(ctx.ana, "user", ctx.ana.id)

    {:ok, comment} = Feed.create_comment(ctx.ana, private.id, %{"body" => "x"})
    assert {:error, :not_found} = report(ctx.bia, "comment", comment.id)

    chat = conversation(ctx.ana, [ctx.mod])
    {:ok, message} = Chat.send_message(ctx.ana, chat.id, %{"body" => "x"})
    assert {:error, :not_found} = report(ctx.bia, "message", message.id)
    assert {:ok, _} = report(ctx.mod, "message", message.id)

    :ok = Social.block(ctx.bia, ctx.ana)
    assert {:ok, _} = report(ctx.bia, "user", ctx.ana.id)
  end

  test "removing content closes every report about it and keeps the evidence", ctx do
    post = post(ctx.ana)
    {:ok, a} = report(ctx.bia, "post", post.id)
    {:ok, b} = report(user("caio"), "post", post.id, "hate")

    {:ok, resolved, []} = Moderation.resolve(ctx.mod, a.id, %{"action" => "remove_content"})
    assert %{status: :resolved, resolution: :remove_content} = resolved
    assert resolved.snapshot["body"] == post.body
    assert resolved.resolved_by.id == ctx.mod.id
    assert {:error, :not_found} = Feed.fetch_post(ctx.ana, post.id)
    assert {:ok, %{status: :resolved}} = Moderation.fetch_report(b.id)

    assert {:error, :report_resolved} =
             Moderation.resolve(ctx.mod, b.id, %{"action" => "dismiss"})
  end

  test "comments and messages can be removed even after disappearing", ctx do
    post = post(ctx.bia)
    {:ok, comment} = Feed.create_comment(ctx.ana, post.id, %{"body" => "x"})
    {:ok, report} = report(ctx.bia, "comment", comment.id)
    :ok = Feed.delete_comment(ctx.ana, comment.id)
    assert {:ok, _, []} = Moderation.resolve(ctx.mod, report.id, %{"action" => "remove_content"})

    chat = conversation(ctx.ana, [ctx.bia])
    {:ok, message} = Chat.send_message(ctx.ana, chat.id, %{"body" => "x"})
    {:ok, report} = report(ctx.bia, "message", message.id)
    assert {:ok, _, []} = Moderation.resolve(ctx.mod, report.id, %{"action" => "remove_content"})
    assert {:ok, %{entries: []}} = Chat.list_messages(ctx.bia, chat.id, %{})
  end

  test "suspension ends sessions and blocks login until it expires", %{ana: ana} = ctx do
    {:ok, {_, token}} = Accounts.login("ana", password())
    {:ok, report} = report(ctx.bia, "user", ana.id, "harassment")

    assert {:error, %{errors: [days: _]}} =
             Moderation.resolve(ctx.mod, report.id, %{"action" => "suspend_user"})

    assert {:error, :nothing_to_remove} =
             Moderation.resolve(ctx.mod, report.id, %{"action" => "remove_content"})

    attrs = %{"action" => "suspend_user", "days" => 7}
    assert {:ok, _, [_, _]} = Moderation.resolve(ctx.mod, report.id, attrs)
    assert {:error, :unauthorized} = Accounts.authenticate(token)
    assert {:error, :account_suspended} = Accounts.login("ana", password())
    assert {:error, :invalid_credentials} = Accounts.login("ana", "wrong")

    Repo.update_all(from(u in Accounts.User, where: u.id == ^ana.id),
      set: [suspended_until: DateTime.add(DateTime.utc_now(), -1)]
    )

    assert {:ok, _} = Accounts.login("ana", password())
  end

  test "a permanent suspension can be lifted", %{ana: ana} = ctx do
    {:ok, report} = report(ctx.bia, "user", ana.id)
    attrs = %{"action" => "suspend_user", "permanent" => true}
    {:ok, _, _} = Moderation.resolve(ctx.mod, report.id, attrs)
    assert {:error, :account_suspended} = Accounts.login("ana", password())
    :ok = Moderation.reinstate("ana")
    assert {:ok, _} = Accounts.login("ana", password())
  end

  test "moderators can't judge themselves nor suspend each other", ctx do
    {:ok, other} = Accounts.set_role("bia", :moderator)
    {:ok, report} = report(ctx.ana, "user", ctx.mod.id)
    assert {:error, :forbidden} = Moderation.resolve(ctx.mod, report.id, %{"action" => "dismiss"})
    attrs = %{"action" => "suspend_user", "days" => 1}
    assert {:error, :forbidden} = Moderation.resolve(other, report.id, attrs)
    assert {:ok, _, []} = Moderation.resolve(other, report.id, %{"action" => "dismiss"})
  end
end
