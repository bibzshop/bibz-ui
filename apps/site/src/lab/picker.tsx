/** Any item of the registry, by its name, its use or its shelf. The last ones opened come first. */
import { useMemo, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/base/ui/command";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/registry/base/ui/popover";
import { Check, ChevronDown } from "@/registry/core/lib/icons";
import { type Entry, entry, SHELVES } from "../catalog";
import { search } from "../search";
import { LAB_ITEMS } from "./scene";

const has = new Set(LAB_ITEMS.map((e) => e.name));
// Whole screens say the most about a theme: they open the list.
const GROUPS = [
  ...SHELVES.filter((s) => s.section === "Templates"),
  ...SHELVES.filter((s) => s.section !== "Templates"),
]
  .map((shelf) => ({ shelf, items: LAB_ITEMS.filter((e) => shelf.has(e)) }))
  .filter((g) => g.items.length > 0);

function Row({ e, current, onPick }: { e: Entry; current: string; onPick: (name: string) => void }) {
  return (
    <CommandItem value={e.name} onSelect={() => onPick(e.name)} className="[content-visibility:auto]">
      <span className="truncate">{e.title ?? e.name}</span>
      {e.name === current && <Check aria-label="On the bench" className="ml-auto" />}
    </CommandItem>
  );
}

export function Picker({
  item,
  onItem,
  open,
  onOpenChange,
}: {
  item: string;
  onItem: (name: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const found = useMemo(() => search(query, (e) => has.has(e.name)).slice(0, 40), [query]);
  const pick = (name: string) => {
    onItem(name);
    onOpenChange(false);
    setQuery("");
  };
  const title = entry(item)?.title ?? item;
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          title="Pick a component (P)"
          className="w-44 min-w-0 shrink justify-between max-sm:w-auto max-sm:flex-1"
        >
          <span className="truncate">
            <span className="sr-only">Component: </span>
            {title}
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-1rem))] p-0">
        <PopoverTitle className="sr-only">Pick a component</PopoverTitle>
        <Command shouldFilter={false} label="Components">
          <CommandInput placeholder={`Search ${LAB_ITEMS.length} components…`} value={query} onValueChange={setQuery} />
          <CommandList className="max-h-[min(26rem,60dvh)]">
            <CommandEmpty>Nothing by that name.</CommandEmpty>
            {query.trim()
              ? found.length > 0 && (
                  <CommandGroup heading="Found">
                    {found.map((e) => (
                      <Row key={e.name} e={e} current={item} onPick={pick} />
                    ))}
                  </CommandGroup>
                )
              : GROUPS.map(({ shelf, items }) => (
                  <CommandGroup key={shelf.id} heading={shelf.name}>
                    {items.map((e) => (
                      <Row key={e.name} e={e} current={item} onPick={pick} />
                    ))}
                  </CommandGroup>
                ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
