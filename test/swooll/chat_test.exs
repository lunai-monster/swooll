defmodule Swooll.ChatTest do
  use Swooll.DataCase
  import Swooll.Fixtures
  alias Swooll.{Chat, Social}

  setup do
    %{ana: user("ana"), bia: user("bia"), caio: user("caio")}
  end

  test "a direct conversation is unique, whoever opens it", %{ana: ana, bia: bia} do
    assert conversation(ana, [bia]).id == conversation(bia, [ana]).id
  end

  test "unread count, inbox order and read receipts", %{ana: ana, bia: bia, caio: caio} do
    with_bia = conversation(ana, [bia])
    with_caio = conversation(ana, [caio])
    {:ok, m1} = Chat.send_message(bia, with_bia.id, %{"body" => "bora?"})
    {:ok, m2} = Chat.send_message(bia, with_bia.id, %{"body" => "perna hoje"})

    assert [first, second] = Chat.list_conversations(ana, %{}).entries
    assert {first.id, second.id} == {with_bia.id, with_caio.id}
    assert first.unread_count == 2
    assert first.last_message.id == m2.id

    :ok = Chat.mark_read(ana, with_bia.id, m2.id)
    :ok = Chat.mark_read(ana, with_bia.id, m1.id)
    {:ok, conversation} = Chat.fetch_conversation(ana, with_bia.id)
    assert conversation.unread_count == 0
  end

  test "client_id makes sending idempotent", %{ana: ana, bia: bia} do
    conversation = conversation(ana, [bia])
    attrs = %{"body" => "oi", "client_id" => Ecto.UUID.generate()}
    {:ok, a} = Chat.send_message(ana, conversation.id, attrs)
    {:ok, b} = Chat.send_message(ana, conversation.id, attrs)
    assert a.id == b.id
  end

  test "a block stops direct messages; outsiders have no access", ctx do
    conversation = conversation(ctx.ana, [ctx.bia])
    assert {:error, :not_found} = Chat.send_message(ctx.caio, conversation.id, %{"body" => "x"})
    :ok = Social.block(ctx.bia, ctx.ana)
    assert {:error, :forbidden} = Chat.send_message(ctx.ana, conversation.id, %{"body" => "x"})

    assert {:error, :invalid_participants} =
             Chat.open_conversation(ctx.ana, %{"usernames" => ["bia"]})
  end

  test "deleting the newest message shows the previous one in the inbox", ctx do
    chat = conversation(ctx.ana, [ctx.bia])
    {:ok, first} = Chat.send_message(ctx.ana, chat.id, %{"body" => "one"})
    {:ok, second} = Chat.send_message(ctx.ana, chat.id, %{"body" => "two"})
    Swooll.Events.subscribe("user:" <> ctx.bia.id)
    :ok = Chat.delete_message(ctx.ana, second.id)
    id = second.id
    assert_received {:event, "message.deleted", %{id: ^id}}

    assert [%{last_message: last, unread_count: 1}] =
             Chat.list_conversations(ctx.bia, %{}).entries

    assert last.id == first.id
  end
end
