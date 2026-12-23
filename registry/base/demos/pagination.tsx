import * as React from "react";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/registry/base/ui/pagination";

const PAGES = 24;

/** First, last, the current page and its neighbours; "…" for what is left out. Always seven slots. */
function slots(page: number) {
  if (page <= 4) return [1, 2, 3, 4, 5, "end", PAGES] as const;
  if (page >= PAGES - 3) return [1, "start", PAGES - 4, PAGES - 3, PAGES - 2, PAGES - 1, PAGES] as const;
  return [1, "start", page - 1, page, page + 1, "end", PAGES] as const;
}

/** What a phone has no room for: the pages that are neither an end nor next to the current one. */
const roomy = (slot: number | string, page: number) =>
  typeof slot === "number" && slot !== 1 && slot !== PAGES && Math.abs(slot - page) > 1;

export default function PaginationDemo() {
  const [page, setPage] = React.useState(2);
  const go = (to: number) => (event: React.MouseEvent) => {
    event.preventDefault();
    setPage(Math.min(PAGES, Math.max(1, to)));
  };
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#previous" aria-disabled={page === 1 || undefined} onClick={go(page - 1)} />
        </PaginationItem>
        {slots(page).map((slot) => (
          <PaginationItem key={slot} className={roomy(slot, page) ? "max-sm:hidden" : undefined}>
            {typeof slot === "number" ? (
              <PaginationLink href={`#${slot}`} isActive={slot === page} onClick={go(slot)}>
                {slot}
              </PaginationLink>
            ) : (
              <PaginationEllipsis />
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#next" aria-disabled={page === PAGES || undefined} onClick={go(page + 1)} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function UnderAList() {
  const [page, setPage] = React.useState(3);
  const go = (to: number) => (event: React.MouseEvent) => {
    event.preventDefault();
    setPage(Math.min(5, Math.max(1, to)));
  };
  return (
    <div className="flex w-full max-w-lg items-center justify-between gap-4 border-t border-line pt-3">
      <p className="text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums">
        <span className="font-medium text-foreground">
          {page * 25 - 24}–{Math.min(page * 25, 118)}
        </span>{" "}
        of 118<span className="max-sm:hidden"> invoices</span>
      </p>
      <Pagination className="mx-0 w-auto">
        <PaginationContent className="gap-0.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <PaginationItem key={n}>
              <PaginationLink size="icon-sm" href={`#${n}`} isActive={n === page} onClick={go(n)}>
                {n}
              </PaginationLink>
            </PaginationItem>
          ))}
        </PaginationContent>
      </Pagination>
    </div>
  );
}

export const variants = {
  "Under a list": UnderAList,
  "Previous and next": () => (
    <Pagination>
      <PaginationContent className="gap-3">
        <PaginationItem>
          <PaginationPrevious href="#previous" />
        </PaginationItem>
        <PaginationItem className="text-sm text-muted-foreground tabular-nums">
          Page <span className="font-medium text-foreground">2</span> of 24
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#next" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  ),
};

export const props = [
  { name: "isActive", type: "boolean", default: "false", description: "On PaginationLink: the current page." },
  { name: "aria-disabled", type: "boolean", description: "On a link: dims it and stops the clicks." },
  { name: "size", type: "ButtonSize", default: '"icon"', description: "On PaginationLink." },
];
