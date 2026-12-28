defmodule Swooll.Events do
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
