defmodule SwoollWeb.Viewer do
  @moduledoc """
  What channels share: knowing who is watching and filtering events accordingly.

  Relations (who I follow, who is blocked) are kept in the channel's memory. When they
  change, `relations.changed` arrives and the channel reloads them and rechecks access, so
  a block takes effect at once, even on open connections.
  """

  import Phoenix.Channel
  import Phoenix.Socket, only: [assign: 3]
  alias Swooll.{Events, Social}
  alias SwoollWeb.{Errors, Serializer}

  @doc """
  Sets the language of the channel process. Each channel is a process, so one event goes
  out in different languages to different viewers. It is the first step of every `join`,
  so that replies and errors are already translated.
  """
  def localize(socket) do
    %{current_user: user, device_locale: device} = socket.assigns
    Swooll.Locale.put(user.locale || device)
    socket
  end

  def attach(socket) do
    # Subscribe before loading so no change is missed in between.
    Events.subscribe("relations:" <> socket.assigns.current_user.id)
    refresh(socket)
  end

  def refresh(socket) do
    user = socket.assigns.current_user

    socket
    |> assign(:current_user, Swooll.Accounts.get_user(user.id) || user)
    |> assign(:relations, Social.relations(user.id))
    |> localize()
  end

  @doc "Reloads the relations and closes the channel if `authorize` no longer passes."
  def revalidate(socket, authorize) do
    socket = refresh(socket)

    case authorize.(socket.assigns.current_user) do
      {:ok, _} ->
        {:noreply, socket}

      _ ->
        push(socket, "access.revoked", %{})
        {:stop, :normal, socket}
    end
  end

  def hidden?(socket, user_id), do: user_id in socket.assigns.relations.hidden

  @doc "Same rule as `Swooll.Social.visible/2`, for a resource already loaded."
  def sees?(socket, %{user_id: owner_id, visibility: visibility}) do
    owner_id == socket.assigns.current_user.id or
      (not hidden?(socket, owner_id) and
         (visibility == "public" or
            (visibility == "followers" and owner_id in socket.assigns.relations.following)))
  end

  def forward(socket, event, payload) do
    push(socket, event, Serializer.render(payload))
    {:noreply, socket}
  end

  def forward_if(socket, true, event, payload), do: forward(socket, event, payload)
  def forward_if(socket, false, _event, _payload), do: {:noreply, socket}

  def reply({:ok, data}, socket), do: {:reply, {:ok, Serializer.render(data)}, socket}
  def reply(:ok, socket), do: {:reply, :ok, socket}
  def reply({:error, error}, socket), do: {:reply, {:error, Errors.body(error)}, socket}

  def join_error({:error, error}), do: {:error, Errors.body(error)}

  def limit(socket, action, max, window_ms) do
    Swooll.RateLimiter.hit({action, socket.assigns.current_user.id}, max, window_ms)
  end
end
