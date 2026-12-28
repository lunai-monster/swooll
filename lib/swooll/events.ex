defmodule Swooll.Events do
  @moduledoc """
  The domain event bus.

  Contexts publish here **after the commit**, knowing nothing about the web layer.
  Channels subscribe and decide what each viewer may see, so an action taken over REST or
  over WebSocket produces exactly the same events.

  Topics:

    * `user:ID`      - private to the person (notifications, inbox)
    * `relations:ID` - a follow, block or membership changed; channels recheck access
    * `author:ID`    - what the person publishes; followers subscribe to it
    * `post:ID`, `workout:ID`, `gym:ID`, `chat:ID`

  The feed uses one topic per author: publishing costs one broadcast however many
  followers there are, and only connected people receive it.
  """

  @pubsub Swooll.PubSub

  def subscribe(topic), do: Phoenix.PubSub.subscribe(@pubsub, "events:" <> topic)
  def unsubscribe(topic), do: Phoenix.PubSub.unsubscribe(@pubsub, "events:" <> topic)

  def broadcast(topic, name, payload \\ %{}) do
    Phoenix.PubSub.broadcast(@pubsub, "events:" <> topic, {:event, name, payload})
  end

  def relations_changed(user_ids) do
    Enum.each(user_ids, &broadcast("relations:" <> &1, "relations.changed"))
  end
end
