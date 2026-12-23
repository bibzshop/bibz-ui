import { LAKE } from "@/registry/base/demos/shared/photos";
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
    meta: "2024 · Sci-fi",
    rating: "8.4",
    poster: art(
      "#1b2a4a",
      "#e0622f",
      '<circle cx="130" cy="110" r="64" fill="#f6d9a8" opacity=".9"/><circle cx="92" cy="150" r="22" fill="#10182b"/>',
    ),
  },
  {
    title: "Salt & Paper",
    meta: "2023 · Drama",
    rating: "7.9",
    poster: art(
      "#f1e4cf",
      "#b9483a",
      '<path d="M0 220 Q60 160 110 210 T200 190 V300 H0Z" fill="#3b2a26" opacity=".85"/>',
    ),
  },
  {
    title: "Nightshift Radio",
    meta: "2025 · Thriller",
    rating: "7.2",
    poster: art(
      "#0e1418",
      "#2f6f6a",
      '<g stroke="#d9f2e6" stroke-width="3" opacity=".8"><path d="M40 80v140M70 110v80M100 60v180M130 100v100M160 130v40"/></g>',
    ),
  },
  {
    title: "The Bright Hours",
    meta: "2022 · Comedy",
    rating: "6.8",
    poster: art(
      "#f7c948",
      "#f2709c",
      '<rect x="50" y="70" width="100" height="140" rx="50" fill="#fff" opacity=".8"/>',
    ),
  },
];

export default function PosterCardDemo() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-4 text-left sm:grid-cols-4">
      {FILMS.map((film) => (
        <PosterCard key={film.title} asChild>
          <a href={`#${film.title}`}>
            <PosterCardMedia src={film.poster}>
              <PosterCardCorner>
                <Badge variant="secondary" className="bg-popover text-popover-foreground">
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
      <PosterCardMedia src={film.poster} alt={film.title}>
        <PosterCardCorner side="top-start">
          <Badge>New</Badge>
        </PosterCardCorner>
        <PosterCardOverlay>
          <div className="type-display text-sm font-heading">{film.title}</div>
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
      <PosterCardMedia ratio={16 / 9} src={LAKE}>
        <PosterCardCorner>
          <Button size="icon-sm" variant="secondary" aria-label="Bookmark">
            <Bookmark />
          </Button>
        </PosterCardCorner>
        <PosterCardOverlay always>
          <div className="type-display text-base font-heading">The Lake House</div>
          <div className="text-xs text-muted-foreground">2026 · Documentary</div>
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
    name: "PosterCardMedia src, alt, tone, reveal",
    type: "string, string, PictureTone, boolean",
    default: "reveal: true",
    description: "An image drawn in the page's render, itself again under the pointer. Or pass any child instead.",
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
