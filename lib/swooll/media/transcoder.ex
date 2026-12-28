defmodule Swooll.Media.Transcoder do
  @moduledoc """
  Re-encodes untrusted files with ffmpeg.

  The input format comes from the file's first bytes and is forced on ffmpeg, which may
  only open local files. That keeps playlists and similar formats from reading other
  files or reaching the network.

  Returns `{:invalid, reason}` when the file itself is the problem and retrying is useless.
  """

  @max_pixels 50_000_000
  @max_seconds 60
  @cpu_limit_seconds "300"
  @encoders ~w(libx264 libopenh264)

  def run(kind, source, dir) do
    with {:ok, format} <- detect(source, kind),
         {:ok, info} <- probe(format, source),
         :ok <- check_limits(kind, info) do
      encode(kind, format, source, dir)
    end
  end

  defp encode(:image, format, source, dir) do
    main = Path.join(dir, "image.webp")

    with :ok <- still(format, source, main, 2048),
         {:ok, thumbnail} <- thumbnail(main, "webp_pipe", dir),
         {:ok, info} <- probe("webp_pipe", main) do
      {:ok, result(main, thumbnail, "image/webp", %{info | duration_ms: nil})}
    end
  end

  defp encode(:video, format, source, dir) do
    main = Path.join(dir, "video.mp4")

    args =
      ["-map", "0:v:0", "-map", "0:a:0?", "-t", "#{@max_seconds}"] ++
        ["-vf", fit(1280) <> ",format=yuv420p", "-c:v", encoder(), "-b:v", "2500k"] ++
        ["-c:a", "aac", "-b:a", "128k", "-ac", "2", "-movflags", "+faststart", main]

    with :ok <- ffmpeg(format, source, args),
         {:ok, thumbnail} <- thumbnail(main, "mov", dir),
         {:ok, info} <- probe("mov", main) do
      {:ok, result(main, thumbnail, "video/mp4", info)}
    end
  end

  defp result(main, thumbnail, content_type, info) do
    Map.merge(info, %{main: main, thumbnail: thumbnail, content_type: content_type})
  end

  defp thumbnail(main, format, dir) do
    path = Path.join(dir, "thumbnail.webp")
    with :ok <- still(format, main, path, 480), do: {:ok, path}
  end

  defp still(format, source, target, size) do
    ffmpeg(format, source, ["-frames:v", "1", "-vf", fit(size), "-c:v", "libwebp", target])
  end

  # Shrinks to fit a square without ever enlarging. H.264 needs even dimensions.
  defp fit(size) do
    "scale=w='min(#{size},iw)':h='min(#{size},ih)':force_original_aspect_ratio=decrease" <>
      ":force_divisible_by=2"
  end

  defp ffmpeg(format, source, args) do
    base =
      ~w(-nostdin -v error -y -timelimit #{@cpu_limit_seconds} -protocol_whitelist file) ++
        ["-f", format, "-i", source, "-map_metadata", "-1", "-map_chapters", "-1"]

    case System.cmd("ffmpeg", base ++ args, stderr_to_stdout: true) do
      {_, 0} -> :ok
      _ -> {:invalid, :unreadable_file}
    end
  end

  defp probe(format, path) do
    args =
      ~w(-v error -protocol_whitelist file -f #{format} -select_streams v:0) ++
        ~w(-show_entries stream=width,height:format=duration -of json) ++ [path]

    with {output, 0} <- System.cmd("ffprobe", args, stderr_to_stdout: true),
         {:ok, %{"streams" => [%{"width" => width, "height" => height} | _]} = data}
         when width > 0 and height > 0 <- Jason.decode(output) do
      {:ok, %{width: width, height: height, duration_ms: duration(data["format"]["duration"])}}
    else
      _ -> {:invalid, :unreadable_file}
    end
  end

  defp duration(value) when is_binary(value) do
    case Float.parse(value) do
      {seconds, _} -> round(seconds * 1000)
      :error -> nil
    end
  end

  defp duration(_), do: nil

  defp check_limits(_kind, %{width: w, height: h}) when w * h > @max_pixels,
    do: {:invalid, :dimensions_too_large}

  defp check_limits(:video, %{duration_ms: nil}), do: {:invalid, :unreadable_file}

  # One second of slack: containers round the duration up.
  defp check_limits(:video, %{duration_ms: ms}) when ms > (@max_seconds + 1) * 1000,
    do: {:invalid, :video_too_long}

  defp check_limits(_, _), do: :ok

  defp detect(path, kind) do
    head = File.open!(path, [:read, :binary], &IO.binread(&1, 12))

    case {kind, head} do
      {:image, <<0xFF, 0xD8, 0xFF, _::binary>>} -> {:ok, "jpeg_pipe"}
      {:image, <<0x89, "PNG", _::binary>>} -> {:ok, "png_pipe"}
      {:image, <<"RIFF", _::binary-size(4), "WEBP">>} -> {:ok, "webp_pipe"}
      {:video, <<_::binary-size(4), "ftyp", _::binary>>} -> {:ok, "mov"}
      _ -> {:invalid, :unsupported_format}
    end
  end

  # Builds of ffmpeg differ in which H.264 encoder they ship.
  defp encoder do
    with nil <- :persistent_term.get(__MODULE__, nil) do
      {available, 0} = System.cmd("ffmpeg", ~w(-hide_banner -encoders), stderr_to_stdout: true)
      encoder = Enum.find(@encoders, &String.contains?(available, " #{&1} "))
      encoder || raise "ffmpeg has none of these H.264 encoders: #{Enum.join(@encoders, ", ")}"
      :persistent_term.put(__MODULE__, encoder)
      encoder
    end
  end
end
