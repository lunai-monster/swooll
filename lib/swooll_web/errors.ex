defmodule SwoollWeb.Errors do
  use Gettext, backend: SwoollWeb.Gettext

  @statuses %{
    bad_request: 400,
    invalid_credentials: 401,
    unauthorized: 401,
    forbidden: 403,
    account_suspended: 403,
    email_unconfirmed: 403,
    not_found: 404,
    workout_finished: 409,
    workout_not_finished: 409,
    upload_incomplete: 409,
    media_unavailable: 409,
    media_in_use: 409,
    report_resolved: 409,
    email_already_confirmed: 409,
    cannot_target_self: 422,
    invalid_participants: 422,
    cannot_leave_direct: 422,
    invalid_code: 422,
    nothing_to_remove: 422,
    rate_limited: 429,
    too_many_uploads: 429
  }

  def build(%Ecto.Changeset{} = changeset) do
    fields = Ecto.Changeset.traverse_errors(changeset, &field_error/1)
    error = %{code: "validation_failed", message: message("validation_failed"), fields: fields}
    {422, %{error: error}}
  end

  def build(code) when is_map_key(@statuses, code) do
    code_string = to_string(code)
    {@statuses[code], %{error: %{code: code_string, message: message(code_string)}}}
  end

  def body(error), do: error |> build() |> elem(1)

  def message("bad_request"), do: dgettext("errors", "Invalid request.")
  def message("invalid_credentials"), do: dgettext("errors", "Wrong username or password.")
  def message("unauthorized"), do: dgettext("errors", "Log in to continue.")
  def message("forbidden"), do: dgettext("errors", "You can't do that.")
  def message("not_found"), do: dgettext("errors", "Not found.")
  def message("email_unconfirmed"), do: dgettext("errors", "Confirm your email first.")

  def message("email_already_confirmed"),
    do: dgettext("errors", "Your email is already confirmed.")

  def message("invalid_code"), do: dgettext("errors", "This code is wrong or has expired.")
  def message("account_suspended"), do: dgettext("errors", "This account is suspended.")

  def message("report_resolved"),
    do: dgettext("errors", "This report has already been resolved.")

  def message("nothing_to_remove"),
    do: dgettext("errors", "A profile can't be removed. Suspend the account instead.")

  def message("workout_finished"), do: dgettext("errors", "This workout is already finished.")

  def message("workout_not_finished"),
    do: dgettext("errors", "Finish the workout before posting it.")

  def message("cannot_target_self"),
    do: dgettext("errors", "You can't do that to your own account.")

  def message("invalid_participants"), do: dgettext("errors", "Choose valid participants.")

  def message("cannot_leave_direct"),
    do: dgettext("errors", "You can't leave a direct conversation.")

  def message("rate_limited"), do: dgettext("errors", "Too many attempts. Wait a moment.")

  def message("upload_incomplete"),
    do: dgettext("errors", "The file hasn't been fully uploaded yet.")

  def message("media_unavailable"),
    do: dgettext("errors", "A photo or video isn't ready or was already used.")

  def message("media_in_use"), do: dgettext("errors", "This photo or video is in use.")

  def message("too_many_uploads"),
    do: dgettext("errors", "Finish your current uploads before starting more.")

  def message("validation_failed"), do: dgettext("errors", "Some fields are invalid.")
  def message("internal_error"), do: dgettext("errors", "Something went wrong on our side.")

  defp field_error({_message, opts}) do
    {code, message, params} = field(opts[:validation] || opts[:constraint], opts[:kind], opts)
    %{code: code, message: message, params: params}
  end

  defp field(:required, _, _), do: {"required", dgettext("errors", "is required"), %{}}

  defp field(:format, _, _),
    do: {"invalid_format", dgettext("errors", "has an invalid format"), %{}}

  defp field(:cast, _, _), do: {"invalid_type", dgettext("errors", "has the wrong type"), %{}}
  defp field(:foreign, _, _), do: {"does_not_exist", dgettext("errors", "does not exist"), %{}}

  defp field(:country, _, _),
    do: {"invalid_country", dgettext("errors", "must be an ISO 3166-1 country code"), %{}}

  defp field(:date, _, _), do: {"invalid", dgettext("errors", "is invalid"), %{}}

  defp field(:acceptance, _, _),
    do: {"not_accepted", dgettext("errors", "must be accepted"), %{}}

  defp field(:min_age, _, opts) do
    age = opts[:min_age]
    message = dgettext("errors", "you must be at least %{age} years old", age: age)
    {"too_young", message, %{min_age: age}}
  end

  defp field(:media, _, _),
    do: {"media_unavailable", dgettext("errors", "must be one of your processed images"), %{}}

  defp field(:duplicates, _, _),
    do: {"duplicated", dgettext("errors", "must not have repeated items"), %{}}

  defp field(:ambiguous_weight, _, _),
    do: {"ambiguous_weight", dgettext("errors", "send weight_kg or weight_lb, not both"), %{}}

  defp field(:inclusion, _, opts) do
    allowed = opts[:enum] || []
    message = dgettext("errors", "must be one of: %{allowed}", allowed: Enum.join(allowed, ", "))
    {"not_allowed", message, %{allowed: allowed}}
  end

  defp field(:unique, _, opts) do
    case to_string(opts[:constraint_name]) do
      "workouts_one_live_per_user" ->
        {"already_live", dgettext("errors", "you already have a live workout"), %{}}

      "checkins_one_active_per_user" ->
        {"already_checked_in", dgettext("errors", "you are already checked in"), %{}}

      _ ->
        {"taken", dgettext("errors", "is already taken"), %{}}
    end
  end

  defp field(:length, :min, opts) do
    min = opts[:count]

    {"too_short", dgettext("errors", "must have at least %{min} characters", min: min),
     %{min: min}}
  end

  defp field(:length, :max, opts) do
    max = opts[:count]

    if opts[:type] == :list,
      do:
        {"too_many", dgettext("errors", "must have at most %{max} items", max: max), %{max: max}},
      else: too_long(max)
  end

  defp field(:number, kind, opts) do
    n = opts[:number]

    message =
      case kind do
        :greater_than -> dgettext("errors", "must be greater than %{limit}", limit: n)
        :greater_than_or_equal_to -> dgettext("errors", "must be at least %{limit}", limit: n)
        :less_than -> dgettext("errors", "must be less than %{limit}", limit: n)
        :less_than_or_equal_to -> dgettext("errors", "must be at most %{limit}", limit: n)
      end

    {"out_of_range", message, %{kind => n}}
  end

  defp field(_, _, _), do: {"invalid", dgettext("errors", "is invalid"), %{}}

  defp too_long(max) do
    {"too_long", dgettext("errors", "must have at most %{max} characters", max: max), %{max: max}}
  end
end
