import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandShortcut,
} from "@/registry/base/ui/command";
import { Kbd } from "@/registry/base/ui/kbd";
import {
  CalendarPlus,
  FilePlus,
  FileText,
  Moon,
  Receipt,
  SearchX,
  Send,
  Settings,
  UserPlus,
} from "@/registry/core/lib/icons";

const recent = [
  { label: "Northwind, March invoice", where: "Invoices", icon: Receipt },
  { label: "Offsite in Lyon", where: "Notes", icon: FileText },
];
const actions = [
  { label: "New note", keys: "⌘N", icon: FilePlus },
  { label: "Schedule a meeting", keys: "⌘⇧M", icon: CalendarPlus },
  { label: "Invite a teammate", keys: "⌘I", icon: UserPlus },
  { label: "Send feedback", icon: Send },
];
const settings = [
  { label: "Switch to dark mode", keys: "⌘⇧L", icon: Moon },
  { label: "Settings", keys: "⌘,", icon: Settings },
];

function Results({ onSelect }: { onSelect?: () => void }) {
  return (
    <>
      <CommandGroup heading="Recent">
        {recent.map(({ label, where, icon: Icon }) => (
          <CommandItem key={label} onSelect={onSelect}>
            <Icon />
            <span className="truncate">{label}</span>
            <span className="ml-auto shrink-0 pl-4 text-xs text-muted-foreground">{where}</span>
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading="Actions">
        {actions.map(({ label, keys, icon: Icon }) => (
          <CommandItem key={label} onSelect={onSelect}>
            <Icon />
            {label}
            {keys && <CommandShortcut>{keys}</CommandShortcut>}
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading="Preferences">
        {settings.map(({ label, keys, icon: Icon }) => (
          <CommandItem key={label} onSelect={onSelect}>
            <Icon />
            {label}
            <CommandShortcut>{keys}</CommandShortcut>
          </CommandItem>
        ))}
      </CommandGroup>
    </>
  );
}

function Nothing() {
  return (
    <CommandEmpty>
      <SearchX className="mb-1.5" />
      <span className="font-medium text-foreground">Nothing by that name</span>
      Try a shorter word, or press ⌘N to write it down as a note.
    </CommandEmpty>
  );
}

function Hints() {
  return (
    <CommandFooter>
      <span>Atlas</span>
      <span className="ml-auto flex items-center gap-1.5">
        Open <Kbd>↵</Kbd>
      </span>
      <span className="flex items-center gap-1.5 max-sm:hidden">
        Move <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
      </span>
    </CommandFooter>
  );
}

const pane = "h-auto w-[30rem] max-w-full rounded-(--overlay-radius) border shadow-(--overlay-shadow)";

export default function CommandDemo() {
  return (
    <Command className={pane}>
      <CommandInput placeholder="Search, or type what you want to do" />
      <CommandList className="max-h-84">
        <Nothing />
        <Results />
      </CommandList>
      <Hints />
    </Command>
  );
}

function InADialog() {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Search <Kbd>⌘K</Kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} showCloseButton={false}>
        <CommandInput placeholder="Search, or type what you want to do" />
        <CommandList>
          <Nothing />
          <Results onSelect={() => setOpen(false)} />
        </CommandList>
        <Hints />
      </CommandDialog>
    </>
  );
}

export const variants = {
  "In a dialog": InADialog,
  Loading: () => (
    <Command className={pane} shouldFilter={false}>
      <CommandInput loading value="north" onValueChange={() => {}} />
      <CommandList>
        <CommandLoading>Searching the invoices</CommandLoading>
      </CommandList>
    </Command>
  ),
  "Nothing found": () => (
    <Command className={pane}>
      <CommandInput value="zanzibar" onValueChange={() => {}} />
      <CommandList>
        <Nothing />
        <Results />
      </CommandList>
    </Command>
  ),
};

export const props = [
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description: "On CommandInput: a spinner instead of the glass.",
  },
  { name: "heading", type: "ReactNode", description: "On CommandGroup: the label of a section." },
  {
    name: "children",
    type: "ReactNode",
    description: 'On CommandShortcut: a string is cut into keys, "⌘⇧K" gives three.',
  },
  { name: "rows", type: "number", default: "3", description: "On CommandLoading: how many rows are announced." },
  { name: "CommandFooter", type: "part", description: "The bar under the list." },
];
