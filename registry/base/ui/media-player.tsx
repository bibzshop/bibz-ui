"use client";

/**
 * MediaPlayer — audio and video on the native `<audio>` / `<video>` elements,
 * with the library's controls: play/pause, a scrubber on `slider`, time,
 * volume and mute, speed, captions (when the media has text tracks),
 * fullscreen and picture-in-picture (when the browser has them). No player
 * library.
 *
 * Keys, while the player has focus: Space or K play/pause, ← / → 5 s, J / L
 * 10 s, ↑ / ↓ volume, M mute, C captions, F fullscreen, Home / End, 0–9 jump
 * to 0–90 %.
 *
 * Ready-made: `VideoPlayer` (`src`, `poster`, `tracks`) and `AudioPlayer`
 * (`src`, `title`, `artist`, `artwork`: a compact row). Props of both: `labels`,
 * `speeds` (default 0.5–2), `onEnded`… and the media element's own
 * (`autoPlay`, `loop`, `preload`, `crossOrigin`).
 *
 * Parts: MediaPlayer (the root and its keyboard), MediaPlayerVideo,
 * MediaPlayerAudio, MediaPlayerControls, MediaPlayerPlay, MediaPlayerSeek,
 * MediaPlayerStart (the large play button over a video that has not started), MediaPlayerTime, MediaPlayerVolume, MediaPlayerSpeed, MediaPlayerCaptions,
 * MediaPlayerPip, MediaPlayerFullscreen, `useMediaPlayer()`, `formatMediaTime`.
 *
 *   <VideoPlayer src="/talk.mp4" poster="/talk.jpg" tracks={[{ src: "/talk.vtt", srclang: "en", label: "English" }]} />
 */
import * as React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Picture } from "@/registry/base/ui/picture";
import { Slider } from "@/registry/base/ui/slider";
import {
  Captions,
  CaptionsOff,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** `75` → `1:15`, `3725` → `1:02:05`. */
function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds % 60);
  const m = Math.floor((seconds / 60) % 60);
  const h = Math.floor(seconds / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const DEFAULT_LABELS = {
  player: "Media player",
  play: "Play",
  pause: "Pause",
  seek: "Seek",
  time: (current: string, total: string) => `${current} of ${total}`,
  volume: "Volume",
  mute: "Mute",
  unmute: "Unmute",
  speed: "Playback speed",
  captionsOn: "Show captions",
  captionsOff: "Hide captions",
  pip: "Picture in picture",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit fullscreen",
};
export type MediaPlayerLabels = typeof DEFAULT_LABELS;

const DEFAULT_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

interface MediaState {
  playing: boolean;
  current: number;
  duration: number;
  volume: number;
  muted: boolean;
  rate: number;
  captions: boolean;
  hasCaptions: boolean;
  fullscreen: boolean;
  pip: boolean;
}

interface MediaPlayerContextValue {
  media: React.RefObject<HTMLMediaElement | null>;
  state: MediaState;
  bind(element: HTMLMediaElement | null): void;
  toggle(): void;
  seek(time: number): void;
  setVolume(volume: number): void;
  toggleMute(): void;
  setRate(rate: number): void;
  toggleCaptions(): void;
  toggleFullscreen(): void;
  togglePip(): void;
  labels: MediaPlayerLabels;
  speeds: readonly number[];
}

const MediaPlayerContext = React.createContext<MediaPlayerContextValue | null>(null);

function useMediaPlayer() {
  const context = React.useContext(MediaPlayerContext);
  if (!context) throw new Error("MediaPlayer parts must be inside <MediaPlayer>.");
  return context;
}

const INITIAL: MediaState = {
  playing: false,
  current: 0,
  duration: 0,
  volume: 1,
  muted: false,
  rate: 1,
  captions: false,
  hasCaptions: false,
  fullscreen: false,
  pip: false,
};

export interface MediaPlayerProps extends React.ComponentProps<"div"> {
  labels?: Partial<MediaPlayerLabels>;
  speeds?: readonly number[];
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function MediaPlayer({
  labels: labelsProp,
  speeds = DEFAULT_SPEEDS,
  effect,
  className,
  onKeyDown,
  ...props
}: MediaPlayerProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const media = React.useRef<HTMLMediaElement | null>(null);
  const [element, setElement] = React.useState<HTMLMediaElement | null>(null);
  const [state, setState] = React.useState<MediaState>(INITIAL);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };

  const bind = React.useCallback((next: HTMLMediaElement | null) => {
    media.current = next;
    setElement(next);
  }, []);

  // The element is the source of truth: its events refresh the state.
  React.useEffect(() => {
    if (!element) return;
    const showing = () => Array.from(element.textTracks ?? []).some((t) => t.mode === "showing");
    const sync = () =>
      setState((s) => ({
        ...s,
        playing: !element.paused && !element.ended,
        current: element.currentTime,
        duration: Number.isFinite(element.duration) ? element.duration : 0,
        volume: element.volume,
        muted: element.muted,
        rate: element.playbackRate,
        hasCaptions: Array.from(element.textTracks ?? []).some((t) => t.kind === "captions" || t.kind === "subtitles"),
        captions: showing(),
      }));
    const events = [
      "play",
      "pause",
      "ended",
      "timeupdate",
      "durationchange",
      "loadedmetadata",
      "volumechange",
      "ratechange",
      "seeked",
    ];
    for (const event of events) element.addEventListener(event, sync);
    element.textTracks?.addEventListener?.("change", sync);
    element.textTracks?.addEventListener?.("addtrack", sync);
    const onEnterPip = () => setState((s) => ({ ...s, pip: true }));
    const onLeavePip = () => setState((s) => ({ ...s, pip: false }));
    element.addEventListener("enterpictureinpicture", onEnterPip);
    element.addEventListener("leavepictureinpicture", onLeavePip);
    sync();
    return () => {
      for (const event of events) element.removeEventListener(event, sync);
      element.textTracks?.removeEventListener?.("change", sync);
      element.textTracks?.removeEventListener?.("addtrack", sync);
      element.removeEventListener("enterpictureinpicture", onEnterPip);
      element.removeEventListener("leavepictureinpicture", onLeavePip);
    };
  }, [element]);

  React.useEffect(() => {
    const onChange = () => setState((s) => ({ ...s, fullscreen: document.fullscreenElement === root.current }));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const api: Omit<MediaPlayerContextValue, "state" | "labels" | "speeds"> = {
    media,
    bind,
    toggle: () => {
      const m = media.current;
      if (!m) return;
      if (m.paused || m.ended) void m.play()?.catch(() => {});
      else m.pause();
    },
    seek: (time) => {
      const m = media.current;
      if (!m) return;
      const end = Number.isFinite(m.duration) ? m.duration : time;
      m.currentTime = Math.min(Math.max(0, time), end);
      setState((s) => ({ ...s, current: m.currentTime }));
    },
    setVolume: (volume) => {
      const m = media.current;
      if (!m) return;
      m.volume = Math.min(1, Math.max(0, volume));
      m.muted = m.volume === 0;
    },
    toggleMute: () => {
      const m = media.current;
      if (!m) return;
      m.muted = !m.muted;
      if (!m.muted && m.volume === 0) m.volume = 0.5;
    },
    setRate: (rate) => {
      if (media.current) media.current.playbackRate = rate;
    },
    toggleCaptions: () => {
      const tracks = Array.from(media.current?.textTracks ?? []).filter(
        (t) => t.kind === "captions" || t.kind === "subtitles",
      );
      const on = tracks.some((t) => t.mode === "showing");
      tracks.forEach((t, i) => {
        t.mode = !on && i === 0 ? "showing" : "disabled";
      });
      setState((s) => ({ ...s, captions: !on && tracks.length > 0 }));
    },
    toggleFullscreen: () => {
      if (document.fullscreenElement) void document.exitFullscreen?.();
      else void root.current?.requestFullscreen?.();
    },
    togglePip: () => {
      const m = media.current;
      if (!(m instanceof HTMLVideoElement)) return;
      if (document.pictureInPictureElement) void document.exitPictureInPicture?.();
      else void m.requestPictureInPicture?.();
    },
  };

  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    // A focused control keeps its own keys (the slider its arrows, a button its Space).
    if (target.closest("[role=slider], [role=menu], input")) return;
    if ((event.key === " " || event.key === "Enter") && target.closest("button")) return;
    const m = media.current;
    if (!m) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const actions: Record<string, () => void> = {
      " ": api.toggle,
      k: api.toggle,
      ArrowLeft: () => api.seek(m.currentTime - 5),
      ArrowRight: () => api.seek(m.currentTime + 5),
      j: () => api.seek(m.currentTime - 10),
      l: () => api.seek(m.currentTime + 10),
      ArrowUp: () => api.setVolume(m.volume + 0.1),
      ArrowDown: () => api.setVolume(m.volume - 0.1),
      m: api.toggleMute,
      c: api.toggleCaptions,
      f: api.toggleFullscreen,
      Home: () => api.seek(0),
      End: () => api.seek(m.duration),
    };
    const action = /^[0-9]$/.test(key) ? () => api.seek((m.duration * Number(key)) / 10) : actions[key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  return (
    <MediaPlayerContext.Provider value={{ ...api, state, labels, speeds }}>
      <div
        ref={root}
        role="region"
        aria-label={labels.player}
        // The player takes its keys when focused.
        tabIndex={props.tabIndex ?? 0}
        data-slot="media-player"
        data-playing={state.playing || undefined}
        data-fullscreen={state.fullscreen || undefined}
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "group/media @container relative overflow-hidden rounded-(--card-radius) outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          effectClass(effect),
          className,
        )}
        onKeyDown={onKey}
        {...props}
      />
    </MediaPlayerContext.Provider>
  );
}

export interface MediaTrack {
  src: string;
  srclang: string;
  label: string;
  kind?: "captions" | "subtitles";
  default?: boolean;
}

/** The `<video>`; a click on it plays or pauses. */
function MediaPlayerVideo({
  className,
  tracks,
  onClick,
  ...props
}: React.ComponentProps<"video"> & { tracks?: readonly MediaTrack[] }) {
  const { bind, toggle } = useMediaPlayer();
  return (
    <video
      ref={bind}
      data-slot="media-player-video"
      playsInline
      className={cn("block aspect-video w-full bg-muted object-contain", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      {...props}
    >
      {tracks?.map((track) => (
        <track
          key={track.src}
          src={track.src}
          srcLang={track.srclang}
          label={track.label}
          kind={track.kind ?? "captions"}
          default={track.default}
        />
      ))}
    </video>
  );
}

/** The `<audio>`, without the browser's controls. */
function MediaPlayerAudio({ className, ...props }: React.ComponentProps<"audio">) {
  const { bind } = useMediaPlayer();
  return <audio ref={bind} data-slot="media-player-audio" className={cn("hidden", className)} {...props} />;
}

/** The bar of controls. */
function MediaPlayerControls({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="media-player-controls"
      className={cn("flex items-center gap-1 px-2 py-1.5 text-sm [&_[data-slot=icon-button]]:shrink-0", className)}
      {...props}
    />
  );
}

function MediaPlayerPlay(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { state, toggle, labels } = useMediaPlayer();
  return (
    <IconButton
      data-slot="media-player-play"
      label={state.playing ? labels.pause : labels.play}
      aria-keyshortcuts="Space k"
      onClick={toggle}
      {...props}
    >
      {state.playing ? <Pause /> : <Play />}
    </IconButton>
  );
}

/** Over the poster until the first play, then it steps back. The bar below carries the same action for the keyboard. */
function MediaPlayerStart({ className, ...props }: React.ComponentProps<"button">) {
  const { state, toggle, labels } = useMediaPlayer();
  const started = state.playing || state.current > 0;
  return (
    <button
      type="button"
      data-slot="media-player-start"
      aria-label={labels.play}
      aria-hidden={started || undefined}
      tabIndex={-1}
      inert={started}
      onClick={toggle}
      className={cn(
        "absolute top-1/2 left-1/2 flex size-14 -translate-1/2 cursor-pointer items-center justify-center rounded-full border border-(--button-line) bg-primary text-primary-foreground shadow-floating outline-none transition-[scale,opacity] duration-(--nerve-release) ease-(--nerve-ease-release) hover:scale-105 active:scale-95 active:duration-(--nerve-press) focus-visible:ring-[3px] focus-visible:ring-ring/50 inert:scale-90 inert:opacity-0 motion-reduced:transition-none [&_svg]:size-6 [&_svg]:fill-current",
        className,
      )}
      {...props}
    >
      {/* A triangle weighs to the left: half a pixel per 12 puts it in the middle of the disc. */}
      <Play aria-hidden className="translate-x-px" />
    </button>
  );
}

/** The scrubber, on `slider`. */
function MediaPlayerSeek({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Slider>, "value" | "onValueChange">) {
  const { state, seek, labels } = useMediaPlayer();
  const [dragging, setDragging] = React.useState<number | null>(null);
  const shown = dragging ?? state.current;
  return (
    <Slider
      data-slot="media-player-seek"
      min={0}
      max={Math.max(state.duration, 0.01)}
      step={0.1}
      value={[shown]}
      disabled={state.duration === 0}
      onValueChange={([value]) => {
        setDragging(value ?? 0);
        seek(value ?? 0);
      }}
      onValueCommit={() => setDragging(null)}
      thumbProps={{
        "aria-label": labels.seek,
        "aria-valuetext": labels.time(formatMediaTime(shown), formatMediaTime(state.duration)),
      }}
      className={cn("min-w-16 flex-1", className)}
      {...props}
    />
  );
}

/** "1:15 / 3:00". */
function MediaPlayerTime({ className, ...props }: React.ComponentProps<"span">) {
  const { state } = useMediaPlayer();
  return (
    <span
      data-slot="media-player-time"
      className={cn("shrink-0 px-1 text-xs text-muted-foreground tabular-nums", className)}
      {...props}
    >
      <span className="text-foreground">{formatMediaTime(state.current)}</span> / {formatMediaTime(state.duration)}
    </span>
  );
}

/** Mute button and a volume slider (the slider shows when the player is 32rem wide or more). */
function MediaPlayerVolume({ className, ...props }: React.ComponentProps<"div">) {
  const { state, setVolume, toggleMute, labels } = useMediaPlayer();
  const level = state.muted ? 0 : state.volume;
  const Icon = level === 0 ? VolumeX : level < 0.5 ? Volume1 : Volume2;
  return (
    <div data-slot="media-player-volume" className={cn("flex items-center gap-1", className)} {...props}>
      <IconButton
        label={state.muted ? labels.unmute : labels.mute}
        size="sm"
        aria-keyshortcuts="m"
        onClick={toggleMute}
      >
        <Icon />
      </IconButton>
      <Slider
        min={0}
        max={1}
        step={0.05}
        value={[level]}
        onValueChange={([value]) => setVolume(value ?? 0)}
        thumbProps={{ "aria-label": labels.volume, "aria-valuetext": `${Math.round(level * 100)} %` }}
        className="hidden w-20 @lg:flex"
      />
    </div>
  );
}

/** Speed menu: 0.5× to 2× by default. */
function MediaPlayerSpeed({ className, ...props }: React.ComponentProps<"button">) {
  const { state, setRate, labels, speeds } = useMediaPlayer();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-slot="media-player-speed"
          aria-label={`${labels.speed}: ${state.rate}×`}
          className={cn(
            "inline-flex h-8 min-w-10 shrink-0 items-center justify-center rounded-(--button-radius) cursor-pointer px-1.5 text-xs font-medium tabular-nums outline-none press hover:bg-accent data-[state=open]:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
            className,
          )}
          {...props}
        >
          {state.rate}×
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-28">
        <DropdownMenuLabel>{labels.speed}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={String(state.rate)} onValueChange={(value) => setRate(Number(value))}>
          {speeds.map((speed) => (
            <DropdownMenuRadioItem key={speed} value={String(speed)}>
              {speed}×
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Captions on or off; rendered only when the media has caption or subtitle tracks. */
function MediaPlayerCaptions(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { state, toggleCaptions, labels } = useMediaPlayer();
  if (!state.hasCaptions) return null;
  return (
    <IconButton
      data-slot="media-player-captions"
      label={state.captions ? labels.captionsOff : labels.captionsOn}
      aria-pressed={state.captions}
      aria-keyshortcuts="c"
      onClick={toggleCaptions}
      {...props}
    >
      {state.captions ? <Captions /> : <CaptionsOff />}
    </IconButton>
  );
}

/** Picture-in-picture; rendered only for a video, where the browser has it. */
function MediaPlayerPip(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { media, state, togglePip, labels } = useMediaPlayer();
  const [supported, setSupported] = React.useState(false);
  React.useEffect(() => {
    setSupported(
      typeof document !== "undefined" &&
        "pictureInPictureEnabled" in document &&
        document.pictureInPictureEnabled &&
        media.current instanceof HTMLVideoElement,
    );
  }, [media]);
  if (!supported) return null;
  return (
    <IconButton data-slot="media-player-pip" label={labels.pip} aria-pressed={state.pip} onClick={togglePip} {...props}>
      <PictureInPicture2 />
    </IconButton>
  );
}

function MediaPlayerFullscreen(props: Omit<React.ComponentProps<typeof IconButton>, "label">) {
  const { state, toggleFullscreen, labels } = useMediaPlayer();
  return (
    <IconButton
      data-slot="media-player-fullscreen"
      label={state.fullscreen ? labels.exitFullscreen : labels.fullscreen}
      aria-keyshortcuts="f"
      onClick={toggleFullscreen}
      {...props}
    >
      {state.fullscreen ? <Minimize /> : <Maximize />}
    </IconButton>
  );
}

type MediaElementProps = Pick<
  React.ComponentProps<"video">,
  "autoPlay" | "loop" | "muted" | "preload" | "crossOrigin" | "onEnded" | "onError"
>;

export interface VideoPlayerProps extends Omit<MediaPlayerProps, "onEnded" | "onError">, MediaElementProps {
  src: string;
  poster?: string;
  tracks?: readonly MediaTrack[];
}

/** A video with its control bar under it. */
function VideoPlayer({
  src,
  poster,
  tracks,
  autoPlay,
  loop,
  muted,
  preload = "metadata",
  crossOrigin,
  onEnded,
  onError,
  className,
  ...props
}: VideoPlayerProps) {
  return (
    <MediaPlayer className={cn("border bg-card shadow-(--card-shadow) surface-card", className)} {...props}>
      <div className="relative">
        <MediaPlayerVideo
          src={src}
          poster={poster}
          tracks={tracks}
          autoPlay={autoPlay}
          loop={loop}
          muted={muted}
          preload={preload}
          crossOrigin={crossOrigin}
          onEnded={onEnded}
          onError={onError}
        />
        {autoPlay ? null : <MediaPlayerStart />}
      </div>
      <div className="grid gap-1 border-t border-line px-2 pt-2 pb-1">
        <MediaPlayerSeek className="px-1" />
        <MediaPlayerControls className="px-0 py-0">
          <MediaPlayerPlay size="sm" />
          <MediaPlayerTime />
          <span className="flex-1" />
          <MediaPlayerVolume />
          <MediaPlayerSpeed />
          <MediaPlayerCaptions size="sm" />
          <MediaPlayerPip size="sm" />
          <MediaPlayerFullscreen size="sm" />
        </MediaPlayerControls>
      </div>
    </MediaPlayer>
  );
}

export interface AudioPlayerProps extends Omit<MediaPlayerProps, "onEnded" | "onError" | "title">, MediaElementProps {
  src: string;
  title?: React.ReactNode;
  artist?: React.ReactNode;
  /** The cover: a square image before the controls, drawn in the page's render. */
  artwork?: string;
}

/** A compact row: play, title, scrubber, time, volume, speed. */
function AudioPlayer({
  src,
  title,
  artist,
  artwork,
  autoPlay,
  loop,
  muted,
  preload = "metadata",
  crossOrigin,
  onEnded,
  onError,
  className,
  ...props
}: AudioPlayerProps) {
  return (
    <MediaPlayer className={cn("border bg-card shadow-(--card-shadow) surface-card", className)} {...props}>
      <MediaPlayerAudio
        src={src}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        preload={preload}
        crossOrigin={crossOrigin}
        onEnded={onEnded}
        onError={onError}
      />
      <MediaPlayerControls className="gap-3 p-2.5">
        {artwork ? (
          <Picture
            src={artwork}
            alt=""
            ratio={1}
            radius="none"
            className="w-12 shrink-0 rounded-[max(4px,calc(var(--card-radius)-0.625rem))]"
          />
        ) : null}
        <MediaPlayerPlay variant="default" />
        <div className="grid min-w-0 flex-1 gap-1">
          {title || artist ? (
            <p className="flex min-w-0 items-baseline gap-2 truncate text-sm">
              {title ? <span className="truncate font-medium">{title}</span> : null}
              {artist ? <span className="truncate text-xs text-muted-foreground">{artist}</span> : null}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <MediaPlayerSeek />
            <MediaPlayerTime />
          </div>
        </div>
        <MediaPlayerVolume />
        <MediaPlayerSpeed />
      </MediaPlayerControls>
    </MediaPlayer>
  );
}

export {
  AudioPlayer,
  formatMediaTime,
  MediaPlayer,
  MediaPlayerAudio,
  MediaPlayerCaptions,
  MediaPlayerControls,
  MediaPlayerFullscreen,
  MediaPlayerPip,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerSpeed,
  MediaPlayerStart,
  MediaPlayerTime,
  MediaPlayerVideo,
  MediaPlayerVolume,
  useMediaPlayer,
  VideoPlayer,
};
