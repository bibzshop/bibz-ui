import { Link } from "react-router";

const DIRECTIONS = [
  {
    id: "a",
    name: "A — The Vault",
    pitch: "A 3D library you walk through: every component is a slab that changes material with the style.",
  },
  {
    id: "b",
    name: "B — Signal",
    pitch: "Kinetic type on a living dither field: the page is cut out of one GPU texture that redraws per style.",
  },
  {
    id: "c",
    name: "C — Atelier",
    pitch: "A specimen sheet in space: real live components on a tilted board, re-skinned by a travelling wave.",
  },
];

/** The art-direction proposals for the showcase, side by side. */
export function DirectionsIndex() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold type-display">Art directions</h1>
      <p className="mt-2 text-muted-foreground">Three proposals for the showcase. Each opens full-screen.</p>
      <ul className="mt-8 grid gap-3">
        {DIRECTIONS.map((d) => (
          <li key={d.id}>
            <Link
              to={`/directions/${d.id}`}
              className="block rounded-(--card-radius) border border-line bg-card p-5 lift"
            >
              <div className="font-medium">{d.name}</div>
              <div className="mt-1 text-sm text-muted-foreground">{d.pitch}</div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
