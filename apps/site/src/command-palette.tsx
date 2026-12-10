/** ⌘K: jump to any component or page. One instance, loaded by the frame the first time it is asked for. */
import { useNavigate } from "react-router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/registry/base/ui/command";
import { SHELVES, shelfItems } from "./catalog";
import { NAV } from "./nav";
import { palette } from "./stores";

export function CommandPalette() {
  const open = palette.use();
  const navigate = useNavigate();

  const go = (to: string) => {
    palette.set(false);
    void navigate(to);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={palette.set}
      title="Go to"
      description="Search the components and the pages of the site."
    >
      <CommandInput placeholder="Find a component or a page" />
      <CommandList>
        <CommandEmpty>Nothing by that name.</CommandEmpty>
        <CommandGroup heading="Pages">
          {NAV.map((n) => (
            <CommandItem key={n.to} value={`page ${n.label}`} onSelect={() => go(n.to)}>
              {n.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {SHELVES.map((shelf) => {
          const items = shelfItems(shelf);
          if (items.length === 0) return null;
          return (
            <CommandGroup key={shelf.id} heading={shelf.name}>
              {items.map((e) => (
                <CommandItem
                  key={e.name}
                  value={`${e.name} ${e.title ?? ""} ${shelf.name} ${(e.categories ?? []).join(" ")} ${(e.meta?.tags ?? []).join(" ")} ${(e.meta?.useCases ?? []).join(" ")}`}
                  onSelect={() => go(`/components/${e.name}`)}
                >
                  <span>{e.title ?? e.name}</span>
                  <span className="ml-auto truncate font-mono text-xs text-muted-foreground">@bibz/{e.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
      </CommandList>
    </CommandDialog>
  );
}
