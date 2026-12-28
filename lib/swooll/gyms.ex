defmodule Swooll.Gyms do
  @moduledoc """
  Gyms and check-ins. A check-in is always an explicit action, expires on its own and
  honors the chosen visibility; people who can't see it only see the gym's occupancy.
  """

  import Ecto.Query
  import Swooll.Search, only: [matches: 2]
  alias Swooll.{Events, Page, Repo, Search, Social}
  alias Swooll.Gyms.{Checkin, Gym}

  @checkin_hours 3

  def list_gyms(params) do
    term = Search.contains(params["q"])

    query = from g in Gym, where: matches(g.name, ^term) or matches(g.city, ^term)

    query =
      case params["country"] do
        country when is_binary(country) -> where(query, country: ^String.upcase(country))
        _ -> query
      end

    query
    |> Page.paginate(params)
    |> Page.update(&put_active_counts/1)
  end

  def fetch_gym(id) do
    with {:ok, gym} <- Repo.fetch(Gym, id), do: {:ok, [gym] |> put_active_counts() |> hd()}
  end

  def create_gym(user, attrs) do
    %Gym{created_by_id: user.id} |> Gym.changeset(attrs) |> Repo.insert()
  end

  def list_active(viewer, gym_id) do
    from(c in active(), where: c.gym_id == ^gym_id, order_by: [desc: c.id], limit: 100)
    |> Social.visible(viewer)
    |> preload([:user, :gym])
    |> Repo.all()
  end

  @doc "Checks into a gym, first leaving the previous one if any."
  def check_in(user, gym_id, attrs) do
    with {:ok, gym} <- Repo.fetch(Gym, gym_id) do
      result =
        Repo.transact(fn ->
          ended = close(from c in Checkin, where: c.user_id == ^user.id)

          checkin = %Checkin{
            user_id: user.id,
            gym_id: gym.id,
            expires_at: DateTime.add(DateTime.utc_now(), @checkin_hours, :hour)
          }

          with {:ok, checkin} <- checkin |> Checkin.changeset(attrs) |> Repo.insert() do
            {:ok, {ended, %{checkin | user: user, gym: gym}}}
          end
        end)

      with {:ok, {ended, checkin}} <- result do
        announce_ended(ended)

        Events.broadcast("gym:" <> gym.id, "checkin.created", %{
          checkin: checkin,
          active_count: active_count(gym.id)
        })

        Events.broadcast("author:" <> user.id, "checkin.created", %{checkin: checkin})
        {:ok, checkin}
      end
    end
  end

  def check_out(user) do
    announce_ended(close(from c in Checkin, where: c.user_id == ^user.id))
    :ok
  end

  def expire_checkins do
    announce_ended(close(from c in Checkin, where: c.expires_at <= ^DateTime.utc_now()))
  end

  def active_count(gym_id) do
    Repo.aggregate(from(c in active(), where: c.gym_id == ^gym_id), :count)
  end

  defp close(query) do
    {_, checkins} =
      Repo.update_all(from(c in query, where: is_nil(c.ended_at), select: c),
        set: [ended_at: DateTime.utc_now()]
      )

    checkins
  end

  defp announce_ended(checkins) do
    for checkin <- checkins do
      Events.broadcast("gym:" <> checkin.gym_id, "checkin.ended", %{
        checkin: checkin,
        active_count: active_count(checkin.gym_id)
      })
    end

    :ok
  end

  defp active do
    from c in Checkin, where: is_nil(c.ended_at) and c.expires_at > ^DateTime.utc_now()
  end

  defp put_active_counts(gyms) do
    ids = Enum.map(gyms, & &1.id)

    counts =
      from(c in active(),
        where: c.gym_id in ^ids,
        group_by: c.gym_id,
        select: {c.gym_id, count()}
      )
      |> Repo.all()
      |> Map.new()

    Enum.map(gyms, &%{&1 | active_count: Map.get(counts, &1.id, 0)})
  end
end
