defmodule SwoollWeb do
  @moduledoc "Entry points of the web layer: `use SwoollWeb, :controller`, `:channel`, `:router`."

  def static_paths, do: ~w(robots.txt)

  def router do
    quote do
      use Phoenix.Router, helpers: false

      # Import common connection and controller functions to use in pipelines
      import Plug.Conn
      import Phoenix.Controller
    end
  end

  def channel do
    quote do
      use Phoenix.Channel
      alias SwoollWeb.{Serializer, Viewer}
    end
  end

  def controller do
    quote do
      use Phoenix.Controller, formats: [:json]

      import Plug.Conn
      import SwoollWeb.API
      alias SwoollWeb.Serializer

      action_fallback SwoollWeb.FallbackController

      defp me(conn), do: conn.assigns.current_user
      # Not every controller needs the authenticated person.
      @compile {:nowarn_unused_function, me: 1}

      unquote(verified_routes())
    end
  end

  def verified_routes do
    quote do
      use Phoenix.VerifiedRoutes,
        endpoint: SwoollWeb.Endpoint,
        router: SwoollWeb.Router,
        statics: SwoollWeb.static_paths()
    end
  end

  @doc """
  When used, dispatch to the appropriate controller/live_view/etc.
  """
  defmacro __using__(which) when is_atom(which) do
    apply(__MODULE__, which, [])
  end
end
