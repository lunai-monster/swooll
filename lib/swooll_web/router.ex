defmodule SwoollWeb.Router do
  use SwoollWeb, :router

  pipeline :api do
    plug :accepts, ["json"]
  end

  pipeline :credentials do
    plug SwoollWeb.Plugs.RateLimit, name: :credentials, limit: 20, window_ms: 60_000
  end

  pipeline :authenticated do
    plug SwoollWeb.Plugs.Authenticate
    plug SwoollWeb.Plugs.RateLimit, name: :api, limit: 600, window_ms: 60_000
  end

  pipeline :readable do
    plug SwoollWeb.Plugs.Identify
    plug SwoollWeb.Plugs.RateLimit, name: :api, limit: 600, window_ms: 60_000
  end

  pipeline :moderator do
    plug SwoollWeb.Plugs.RequireModerator
  end

  pipeline :confirmed do
    plug SwoollWeb.Plugs.RequireConfirmedEmail
  end

  if Application.compile_env(:swooll, :dev_routes) do
    forward "/dev/mailbox", Plug.Swoosh.MailboxPreview
  end

  scope "/api/v1", SwoollWeb do
    pipe_through :api
    get "/health", HealthController, :show
    get "/legal", LegalController, :show
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :credentials]
    post "/auth/register", AuthController, :register
    post "/auth/login", AuthController, :login
    post "/auth/password/code", AuthController, :request_reset
    put "/auth/password", AuthController, :reset
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :authenticated, :credentials]
    put "/me/password", MeController, :password
    delete "/me", MeController, :delete
    post "/me/export", ExportController, :create
    put "/me/email", MeController, :change_email
    post "/me/email/code", MeController, :request_confirmation
    put "/me/email/confirmation", MeController, :confirm_email
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :readable]
    get "/users/:username", UserController, :show
    get "/users/:username/posts", UserController, :posts
    get "/users/:username/workouts", UserController, :workouts
    get "/users/:username/records", UserController, :records
    get "/posts/:id", PostController, :show
    get "/posts/:id/comments", PostController, :comments
    get "/workouts/:id", WorkoutController, :show
  end

  scope "/api/v1/moderation", SwoollWeb do
    pipe_through [:api, :authenticated, :moderator]
    get "/reports", ModerationController, :index
    get "/reports/:id", ModerationController, :show
    put "/reports/:id/resolution", ModerationController, :resolve
    put "/circles/:id/pin", ModerationController, :pin
    delete "/circles/:id/pin", ModerationController, :unpin
    delete "/users/:username/suspension", ModerationController, :reinstate
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :authenticated, :confirmed]
    post "/media", MediaController, :create
    post "/gyms", GymController, :create
    post "/conversations", ConversationController, :create
  end

  scope "/api/v1", SwoollWeb do
    pipe_through [:api, :authenticated]

    post "/reports", ModerationController, :report
    post "/auth/socket", AuthController, :socket
    delete "/auth/session", AuthController, :logout

    get "/me", MeController, :show
    get "/me/export", ExportController, :show
    put "/me/terms", MeController, :accept_terms
    patch "/me", MeController, :update
    get "/me/blocks", MeController, :blocks
    delete "/me/checkin", MeController, :check_out
    get "/notifications", MeController, :notifications
    post "/notifications/read", MeController, :read_notifications

    get "/users", UserController, :index
    get "/users/:username/followers", UserController, :followers
    get "/users/:username/following", UserController, :following
    put "/users/:username/follow", UserController, :follow
    delete "/users/:username/follow", UserController, :unfollow
    put "/users/:username/block", UserController, :block
    delete "/users/:username/block", UserController, :unblock

    get "/feed", PostController, :feed
    get "/explore", PostController, :explore
    post "/posts", PostController, :create
    patch "/posts/:id", PostController, :update
    delete "/posts/:id", PostController, :delete
    put "/posts/:id/respect", PostController, :respect
    delete "/posts/:id/respect", PostController, :unrespect
    post "/posts/:id/comments", PostController, :create_comment
    delete "/comments/:id", PostController, :delete_comment

    get "/media/:id", MediaController, :show
    post "/media/:id/complete", MediaController, :complete
    delete "/media/:id", MediaController, :delete

    get "/exercises", WorkoutController, :exercises
    get "/live", WorkoutController, :live
    post "/workouts", WorkoutController, :create
    delete "/workouts/:id", WorkoutController, :delete
    post "/workouts/:id/finish", WorkoutController, :finish
    post "/workouts/:id/sets", WorkoutController, :add_set
    delete "/workouts/:id/sets/:set_id", WorkoutController, :delete_set

    get "/gyms", GymController, :index
    get "/gyms/:id", GymController, :show
    get "/gyms/:id/checkins", GymController, :checkins
    post "/gyms/:id/checkins", GymController, :check_in

    get "/floor", CircleController, :floor
    get "/circles", CircleController, :index
    post "/circles", CircleController, :create
    get "/circles/:id", CircleController, :show
    delete "/circles/:id", CircleController, :delete
    get "/circles/:id/remarks", CircleController, :remarks
    post "/circles/:id/remarks", CircleController, :speak
    put "/circles/:id/read", CircleController, :read
    patch "/remarks/:id", CircleController, :edit_remark
    delete "/remarks/:id", CircleController, :delete_remark
    put "/remarks/:id/vote", CircleController, :vote
    delete "/remarks/:id/vote", CircleController, :unvote
    put "/remarks/:id/reactions/:emoji", CircleController, :react
    delete "/remarks/:id/reactions/:emoji", CircleController, :unreact

    get "/conversations", ConversationController, :index
    get "/conversations/:id", ConversationController, :show
    delete "/conversations/:id/membership", ConversationController, :leave
    get "/conversations/:id/messages", ConversationController, :messages
    post "/conversations/:id/messages", ConversationController, :send_message
    delete "/messages/:id", ConversationController, :delete_message
    put "/conversations/:id/read", ConversationController, :read
  end
end
