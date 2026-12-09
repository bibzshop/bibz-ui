import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Bookmark, Play, Plus, Star } from "@/registry/core/lib/icons";
import {
  PosterCard,
  PosterCardContent,
  PosterCardCorner,
  PosterCardMedia,
  PosterCardMeta,
  PosterCardOverlay,
  PosterCardTitle,
} from "@/registry/patterns/ui/poster-card";

/** Inline artwork, no network: a two-tone poster with a title block. */
function art(a: string, b: string, shape: string) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="200" height="300" fill="url(#g)"/>${shape}</svg>`,
  )}`;
}

const FILMS = [
  {
    title: "The Long Orbit",
    meta: "2024 · Sci-fi · 2h 11",
    rating: "8.4",
    poster: art(
      "#1b2a4a",
      "#e0622f",
      '<circle cx="130" cy="110" r="64" fill="#f6d9a8" opacity=".9"/><circle cx="92" cy="150" r="22" fill="#10182b"/>',
    ),
  },
  {
    title: "Salt & Paper",
    meta: "2023 · Drama · 1h 48",
    rating: "7.9",
    poster: art(
      "#f1e4cf",
      "#b9483a",
      '<path d="M0 220 Q60 160 110 210 T200 190 V300 H0Z" fill="#3b2a26" opacity=".85"/>',
    ),
  },
  {
    title: "Nightshift Radio",
    meta: "2025 · Thriller · 1h 37",
    rating: "7.2",
    poster: art(
      "#0e1418",
      "#2f6f6a",
      '<g stroke="#d9f2e6" stroke-width="3" opacity=".8"><path d="M40 80v140M70 110v80M100 60v180M130 100v100M160 130v40"/></g>',
    ),
  },
  {
    title: "Les Heures Claires",
    meta: "2022 · Comedy · 1h 29",
    rating: "6.8",
    poster: art(
      "#f7c948",
      "#f2709c",
      '<rect x="50" y="70" width="100" height="140" rx="50" fill="#fff" opacity=".8"/>',
    ),
  },
];

export const layout = "padded";

export default function PosterCardDemo() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {FILMS.map((film) => (
        <PosterCard key={film.title} asChild>
          <a href={`#${film.title}`}>
            <PosterCardMedia>
              <img src={film.poster} alt="" />
              <PosterCardCorner>
                <Badge variant="secondary">
                  <Star /> {film.rating}
                </Badge>
              </PosterCardCorner>
            </PosterCardMedia>
            <PosterCardContent>
              <PosterCardTitle>{film.title}</PosterCardTitle>
              <PosterCardMeta>{film.meta}</PosterCardMeta>
            </PosterCardContent>
          </a>
        </PosterCard>
      ))}
    </div>
  );
}

const film = FILMS[0]!;

export const variants = {
  "Overlay with actions": () => (
    <PosterCard className="w-48">
      <PosterCardMedia>
        <img src={film.poster} alt={film.title} />
        <PosterCardCorner side="top-start">
          <Badge>New</Badge>
        </PosterCardCorner>
        <PosterCardOverlay>
          <div className="text-sm font-medium">{film.title}</div>
          <div className="flex gap-1.5">
            <Button size="sm" className="flex-1">
              <Play /> Play
            </Button>
            <Button size="icon-sm" variant="secondary" aria-label="Add to list">
              <Plus />
            </Button>
          </div>
        </PosterCardOverlay>
      </PosterCardMedia>
    </PosterCard>
  ),
  "Landscape, title always shown": () => (
    <PosterCard className="w-full max-w-80">
      <PosterCardMedia ratio={16 / 9}>
        <img src={FILMS[2]!.poster} alt="" />
        <PosterCardCorner>
          <Button size="icon-sm" variant="secondary" aria-label="Bookmark">
            <Bookmark />
          </Button>
        </PosterCardCorner>
        <PosterCardOverlay always>
          <div className="text-base font-semibold">{FILMS[2]!.title}</div>
          <div className="text-xs opacity-80">{FILMS[2]!.meta}</div>
        </PosterCardOverlay>
      </PosterCardMedia>
    </PosterCard>
  ),
  "Any media: a gradient, not an image": () => (
    <PosterCard className="w-40">
      <PosterCardMedia>
        <div className="size-full bg-linear-to-br from-primary to-chart-2" />
      </PosterCardMedia>
      <PosterCardContent>
        <PosterCardTitle>Untitled project</PosterCardTitle>
        <PosterCardMeta>No cover yet</PosterCardMeta>
      </PosterCardContent>
    </PosterCard>
  ),
};

export const props = [
  {
    name: "PosterCard asChild",
    type: "boolean",
    default: "false",
    description: "Render the child (a link) as the card.",
  },
  {
    name: "PosterCardMedia ratio",
    type: "number",
    default: "2 / 3",
    description: "Width over height of the media frame.",
  },
  {
    name: "PosterCardCorner side",
    type: '"top-start" | "top-end" | "bottom-start" | "bottom-end"',
    default: '"top-end"',
    description: "Which corner of the media the slot is pinned to.",
  },
  {
    name: "PosterCardOverlay always",
    type: "boolean",
    default: "false",
    description: "Keep the overlay visible instead of revealing it on hover.",
  },
];
