import * as React from "react";

import { Duel, DuelCard, DuelControls, type DuelOutcome, DuelVersus } from "@/registry/base/ui/duel";

const FILMS = [
  { title: "Spirited Away", year: 2001, by: "Hayao Miyazaki" },
  { title: "In the Mood for Love", year: 2000, by: "Wong Kar-wai" },
  { title: "Paddington 2", year: 2017, by: "Paul King" },
  { title: "Portrait of a Lady on Fire", year: 2019, by: "Céline Sciamma" },
  { title: "Mad Max: Fury Road", year: 2015, by: "George Miller" },
];

type Film = (typeof FILMS)[number];

function Poster({ film }: { film: Film }) {
  return (
    <div className="grid gap-2">
      <div className="flex aspect-[2/3] items-end rounded-(--field-radius) bg-muted p-3">
        <span className="type-display text-lg leading-tight font-semibold">{film.title}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        {film.year} · {film.by}
      </p>
    </div>
  );
}

export default function DuelDemo() {
  const [round, setRound] = React.useState(0);
  const [log, setLog] = React.useState<string[]>([]);
  const a = FILMS[round % FILMS.length]!;
  const b = FILMS[(round + 1) % FILMS.length]!;
  const record = (outcome: DuelOutcome) => {
    const text = outcome === "left" ? a.title : outcome === "right" ? b.title : outcome === "tie" ? "Tie" : "Skipped";
    setLog((l) => [text, ...l].slice(0, 3));
    setRound((r) => r + 1);
  };
  return (
    <div className="grid w-full max-w-md gap-3">
      <Duel onChoose={record} aria-label="Which film do you prefer?">
        <p className="text-center text-sm font-medium">Which do you prefer?</p>
        <div className="flex items-stretch gap-3">
          <DuelCard side="left">
            <Poster film={a} />
          </DuelCard>
          <DuelVersus />
          <DuelCard side="right">
            <Poster film={b} />
          </DuelCard>
        </div>
        <DuelControls />
      </Duel>
      <p data-testid="duel-log" className="min-h-5 text-center text-xs text-muted-foreground" aria-live="polite">
        {log.length ? `Last: ${log.join(" · ")}` : "Focus the duel and use ← → ↑ Space, swipe, or click a card."}
      </p>
    </div>
  );
}

export const variants = {
  "Simple, no tie or skip": () => (
    <Duel
      className="w-full max-w-sm"
      allowTie={false}
      allowSkip={false}
      onChoose={() => {}}
      left={<p className="py-6 text-center font-medium">Tea</p>}
      right={<p className="py-6 text-center font-medium">Coffee</p>}
    />
  ),
};

export const props = [
  { name: "onChoose", type: '(outcome: "left" | "right" | "tie" | "skip") => void' },
  { name: "left / right", type: "ReactNode", description: "Card content, when the parts are not used." },
  { name: "allowTie / allowSkip", type: "boolean", default: "true" },
  { name: "global", type: "boolean", default: "false", description: "Listen to the keys on the window, not on focus." },
  { name: "disabled", type: "boolean", default: "false", description: "While an answer is being saved." },
  { name: "labels", type: "{ left, right, tie, skip, versus }" },
];
