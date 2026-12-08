import { Link } from "react-router";

const DIRECTIONS = [
  { id: "a", name: "A" },
  { id: "b", name: "B" },
  { id: "c", name: "C" },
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
              Direction {d.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
