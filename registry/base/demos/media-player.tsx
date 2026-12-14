import * as React from "react";

import {
  AudioPlayer,
  MediaPlayer,
  MediaPlayerAudio,
  MediaPlayerControls,
  MediaPlayerPlay,
  MediaPlayerSeek,
  MediaPlayerTime,
  VideoPlayer,
} from "@/registry/base/ui/media-player";

/** A silent mono WAV of `seconds`, as a data URI: the demo needs no file and no network. */
function silentWav(seconds: number, rate = 8000): string {
  const samples = seconds * rate;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  bytes.fill(128, 44);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:audio/wav;base64,${btoa(binary)}`;
}

const CAPTIONS = `data:text/vtt;charset=utf-8,${encodeURIComponent(
  "WEBVTT\n\n00:00.000 --> 00:06.000\nA silent clip, generated in the browser.\n\n00:06.000 --> 00:20.000\nPress C to hide the captions.\n",
)}`;

const POSTER = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="470" cy="120" r="70" fill="#fbbf24" opacity=".85"/><path d="M0 360V250l120-70 110 60 130-90 280 120v90z" fill="#0f172a" opacity=".7"/></svg>`,
)}`;

function useClip(seconds: number) {
  return React.useMemo(() => silentWav(seconds), [seconds]);
}

export default function MediaPlayerDemo() {
  const src = useClip(20);
  return (
    <VideoPlayer
      className="w-full max-w-xl"
      src={src}
      poster={POSTER}
      tracks={[{ src: CAPTIONS, srclang: "en", label: "English", default: true }]}
    />
  );
}

export const variants = {
  "Audio row": () => {
    const src = useClip(95);
    return <AudioPlayer className="w-full max-w-md" src={src} title="Episode 12 — Tokens" artist="Bibz Radio" />;
  },
  "Composed: minimal": () => {
    const src = useClip(30);
    return (
      <MediaPlayer className="w-full max-w-xs border border-line">
        <MediaPlayerAudio src={src} preload="metadata" />
        <MediaPlayerControls>
          <MediaPlayerPlay size="sm" />
          <MediaPlayerSeek />
          <MediaPlayerTime />
        </MediaPlayerControls>
      </MediaPlayer>
    );
  },
};

export const props = [
  { name: "src", type: "string", description: "VideoPlayer and AudioPlayer." },
  { name: "poster", type: "string", description: "VideoPlayer." },
  { name: "tracks", type: "{ src, srclang, label, kind?, default? }[]", description: "Captions or subtitles (VTT)." },
  { name: "title / artist", type: "ReactNode", description: "AudioPlayer." },
  { name: "speeds", type: "number[]", default: "[0.5, 0.75, 1, 1.25, 1.5, 2]" },
  { name: "labels", type: "Partial<MediaPlayerLabels>", description: "Every accessible name, English by default." },
  { name: "autoPlay / loop / muted / preload", type: "the media element's", default: 'preload "metadata"' },
  { name: "keys", type: "—", description: "Space/K, ←/→ 5 s, J/L 10 s, ↑/↓ volume, M, C, F, Home/End, 0–9." },
];
