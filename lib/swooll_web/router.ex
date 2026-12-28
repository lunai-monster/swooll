defmodule SwoollWeb.Router do
  use SwoollWeb, :router

  pipeline :api do
    plug :accepts, ["json"]
  end

  # Passwords go through here: a tight limit against brute force.
  pipeline :credentials do
    plug SwoollWeb.Plugs.RateLimit, name: :credentials, limit: 20, window_ms: 60_000
  end

  pipeline :authenticated do
    plug SwoollWeb.Plugs.Authenticate
    plug SwoollWeb.Plugs.RateLimit, name: :api, limit: 600, window_ms: 60_000
  end

  scope "/api/v1", SwoollWeb do
    pipe_through :api
    get "/health", HealthController, :show
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :credentials]
    post "/auth/register", AuthController, :register
    post "/auth/login", AuthController, :login
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :authenticated, :credentials]
    put "/me/password", MeController, :password
    delete "/me", MeController, :delete
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :authenticated]

    delete "/auth/session", AuthController, :logout

    get "/me", MeController, :show
    patch "/me", MeController, :update
    get "/me/blocks", MeController, :blocks
    delete "/me/checkin", MeController, :check_out
    get "/notifications", MeController, :notifications
    post "/notifications/read", MeController, :read_notifications

    get "/users", UserController, :index
    get "/users/:username", UserController, :show
    get "/users/:username/posts", UserController, :posts
    get "/users/:username/workouts", UserController, :workouts
    get "/users/:username/records", UserController, :records
    get "/users/:username/followers", UserController, :followers
    get "/users/:username/following", UserController, :following
    put "/users/:username/follow", UserController, :follow
    delete "/users/:username/follow", UserController, :unfollow
    put "/users/:username/block", UserController, :block
    delete "/users/:username/block", UserController, :unblock

    get "/feed", PostController, :feed
    get "/explore", PostController, :explore
    post "/posts", PostController, :create
    get "/posts/:id", PostController, :show
    delete "/posts/:id", PostController, :delete
    put "/posts/:id/respect", PostController, :respect
    delete "/posts/:id/respect", PostController, :unrespect
    get "/posts/:id/comments", PostController, :comments
    post "/posts/:id/comments", PostController, :create_comment
    delete "/comments/:id", PostController, :delete_comment

    post "/media", MediaController, :create
    get "/media/:id", MediaController, :show
    post "/media/:id/complete", MediaController, :complete
    delete "/media/:id", MediaController, :delete

    get "/exercises", WorkoutController, :exercises
    get "/live", WorkoutController, :live
    post "/workouts", WorkoutController, :create
    get "/workouts/:id", WorkoutController, :show
    delete "/workouts/:id", WorkoutController, :delete
    post "/workouts/:id/finish", WorkoutController, :finish
    post "/workouts/:id/sets", WorkoutController, :add_set
    delete "/workouts/:id/sets/:set_id", WorkoutController, :delete_set

    get "/gyms", GymController, :index
    post "/gyms", GymController, :create
    get "/gyms/:id", GymController, :show
    get "/gyms/:id/checkins", GymController, :checkins
    post "/gyms/:id/checkins", GymController, :check_in

    get "/conversations", ConversationController, :index
    post "/conversations", ConversationController, :create
    get "/conversations/:id", ConversationController, :show
    delete "/conversations/:id/membership", ConversationController, :leave
    get "/conversations/:id/messages", ConversationController, :messages
    post "/conversations/:id/messages", ConversationController, :send_message
    put "/conversations/:id/read", ConversationController, :read
  end
end
