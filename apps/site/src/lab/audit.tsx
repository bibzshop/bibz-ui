/**
 * The audit: every primitive on one page, in the current theme. Read by eye and
 * by `pnpm style:audit`, which opens `/lab?skin=…&mode=…&palette=…&shelf=…` and
 * takes one picture per `[data-lab-shelf]`.
 */
import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Link } from "react-router";
import { type Entry, loadDemo, type PrimitivesId, SHELVES } from "../catalog";
import { Preview } from "../demo";
import { useNear } from "../hooks";
import { LAB_ITEMS } from "./scene";

export const AUDIT_SHELVES = SHELVES.map((shelf) => ({ shelf, items: LAB_ITEMS.filter((e) => shelf.has(e)) })).filter(
  (s) => s.items.length > 0,
);
const PRIMITIVES_ONLY = AUDIT_SHELVES.filter((s) => s.shelf.section === "Primitives");

const demos = new Map<string, ComponentType>();
function demoOf(e: Entry, lib: PrimitivesId): ComponentType {
  const key = `${lib}/${e.name}`;
  let Demo = demos.get(key);
  if (!Demo) {
    Demo = lazy(async () => (await loadDemo(e, lib)) ?? { default: () => null });
    demos.set(key, Demo);
  }
  return Demo;
}

const Waiting = () => <div className="h-56 rounded-(--card-radius) bg-muted" />;

function Item({ e, lib, eager }: { e: Entry; lib: PrimitivesId; eager: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const Demo = demoOf(e, lib);
  return (
    <div ref={ref} data-lab-item={e.name} className="min-w-0">
      <Link
        to={`/lab?item=${e.name}`}
        className="mb-1.5 inline-flex min-h-6 items-center text-xs text-muted-foreground hover:text-foreground"
      >
        {e.title ?? e.name}
      </Link>
      {near || eager ? (
        <Suspense fallback={<Waiting />}>
          <Preview Demo={Demo} layout="center" />
        </Suspense>
      ) : (
        <Waiting />
      )}
    </div>
  );
}

export function Audit({ only, lib }: { only: string; lib: PrimitivesId }) {
  const shown = only ? AUDIT_SHELVES.filter((s) => s.shelf.id === only) : PRIMITIVES_ONLY;
  return (
    <div className="mx-auto w-full max-w-[110rem] space-y-14 px-4 py-8 sm:px-8">
      {shown.map(({ shelf, items }) => (
        <section key={shelf.id} data-lab-shelf={shelf.id} aria-labelledby={`shelf-${shelf.id}`}>
          <h2 id={`shelf-${shelf.id}`} className="text-xl font-semibold type-display">
            {shelf.name} <span className="text-sm font-normal text-muted-foreground tabular-nums">{items.length}</span>
          </h2>
          <div className="mt-5 grid gap-x-4 gap-y-6 lg:grid-cols-2 2xl:grid-cols-3">
            {items.map((e) => (
              // One shelf is a picture to take: all of it is there from the start.
              <Item key={e.name} e={e} lib={lib} eager={Boolean(only)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The shelves the audit script looks for, on a view that shows none. */
export const ShelfMarks = () => (
  <div hidden aria-hidden>
    {PRIMITIVES_ONLY.map(({ shelf }) => (
      <span key={shelf.id} data-lab-shelf={shelf.id} />
    ))}
  </div>
);
