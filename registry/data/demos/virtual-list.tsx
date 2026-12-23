"use client";

import * as React from "react";

import { VirtualList } from "@/registry/data/ui/virtual-list/virtual-list";

export const layout = "center";

interface Contact {
  id: string;
  name: string;
  role: string;
  note?: string;
}

const FIRST =
  "Ada Amir Bea Carlos Chloe Dana Elio Emma Farah Finn Grace Hana Hugo Ines Ivan Jonas Kai Lena Liam Maya Mila Nadia Noah Olga Omar Paul Quinn Rosa Sami Tess Uma Victor Wen Yann Zoe".split(
    " ",
  );
const LAST =
  "Abbott Bauer Castro Dubois Evans Fischer Garcia Haddad Ito Jensen Keller Lopez Moreau Novak Okafor Park Rossi Silva Tanaka Weber".split(
    " ",
  );
const ROLES = ["Product designer", "Account manager", "Site engineer", "Support lead", "Data analyst"];
const NOTES = [
  "Prefers a call in the morning.",
  "Signs the yearly contract. Copy the finance team on anything above the usual amount, and leave a week before the end of the quarter.",
  "Away until Monday; reach the team inbox for anything urgent.",
];

/** 5,600 people in name order. The same every time: no random. */
const PEOPLE: Contact[] = FIRST.flatMap((first, f) =>
  LAST.flatMap((last, l) =>
    Array.from({ length: 8 }, (_, n) => {
      const seed = f * 31 + l * 7 + n * 13;
      return {
        id: `${f}-${l}-${n}`,
        name: `${first} ${String.fromCharCode(65 + n * 3 + (seed % 3))}. ${last}`,
        role: ROLES[seed % ROLES.length] ?? "",
        ...(seed % 6 === 0 ? { note: NOTES[(seed / 6) % NOTES.length] ?? "" } : {}),
      };
    }),
  ),
);

const contactKey = (c: Contact) => c.id;
const contactText = (c: Contact) => c.name;
const initial = (c: Contact) => c.name.charAt(0);

const renderContact = (c: Contact) => (
  <div className="px-3 py-2.5 text-sm">
    <div className="flex items-baseline gap-3">
      <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
      <span className="shrink-0 text-xs text-muted-foreground">{c.role}</span>
    </div>
    {c.note && <p className="mt-0.5 text-xs text-pretty text-muted-foreground">{c.note}</p>}
  </div>
);

const frame = "w-full rounded-(--card-radius) border bg-card shadow-(--card-shadow) surface-card";

export default function VirtualListDemo() {
  const [value, setValue] = React.useState<string | null>("0-1-2");
  return (
    <div className="w-full max-w-md space-y-2">
      <VirtualList
        label="Contacts"
        items={PEOPLE}
        getItemKey={contactKey}
        getItemText={contactText}
        renderItem={renderContact}
        groupBy={initial}
        estimateSize={41}
        value={value}
        onValueChange={setValue}
        className={`${frame} h-112`}
      />
      <p className="px-1 text-xs text-muted-foreground tabular-nums">
        {PEOPLE.length.toLocaleString("en-US")} contacts. Type a name to jump to it.
      </p>
    </div>
  );
}

interface Line {
  id: string;
  text: string;
}
const line = (i: number): Line => ({ id: String(i), text: `Delivery ${1000 + i} left the warehouse` });
const lineKey = (l: Line) => l.id;
const renderLine = (l: Line) => <div className="flex h-10 items-center px-3 text-sm tabular-nums">{l.text}</div>;

function Endless() {
  const [lines, setLines] = React.useState(() => Array.from({ length: 40 }, (_, i) => line(i)));
  const [busy, setBusy] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <VirtualList
      label="Deliveries"
      items={lines}
      getItemKey={lineKey}
      renderItem={renderLine}
      estimateSize={40}
      loadingMore={busy}
      onEndReached={() => {
        if (lines.length >= 400) return;
        setBusy(true);
        timer.current = setTimeout(() => {
          setLines((list) => [...list, ...Array.from({ length: 40 }, (_, i) => line(list.length + i))]);
          setBusy(false);
        }, 700);
      }}
      className={`${frame} h-80 max-w-md`}
    />
  );
}

export const variants = {
  LoadsMoreAtTheEnd: Endless,
  PlainRows: () => (
    <VirtualList
      label="Contacts"
      items={PEOPLE}
      getItemKey={contactKey}
      renderItem={renderContact}
      groupBy={initial}
      estimateSize={41}
      className={`${frame} h-80 max-w-md`}
    />
  ),
  Loading: () => (
    <VirtualList
      label="contacts"
      items={[]}
      getItemKey={contactKey}
      renderItem={renderContact}
      loading
      className={`${frame} h-80 max-w-md`}
    />
  ),
  Empty: () => (
    <VirtualList
      label="Contacts"
      items={[]}
      getItemKey={contactKey}
      renderItem={renderContact}
      empty="No contact yet. Import a file to start."
      className={`${frame} h-40 max-w-md`}
    />
  ),
};

export const props = [
  {
    name: "items",
    type: "T[]",
    required: true,
    description: "The rows, in order; grouped rows must follow one another.",
  },
  { name: "getItemKey", type: "(item: T, index: number) => string", required: true, description: "A stable key." },
  {
    name: "renderItem",
    type: "(item: T, state: { index, active, selected }) => ReactNode",
    required: true,
    description: "A row's content. Keep the function stable: a row redraws only when its item or state changes.",
  },
  { name: "label", type: "string", required: true, description: "The list's accessible name." },
  { name: "groupBy", type: "(item: T) => string", description: "Adds a sticky header per group." },
  { name: "renderGroup", type: "(group: string, count: number) => ReactNode", description: "Your own group header." },
  {
    name: "estimateSize",
    type: "number",
    default: "44",
    description: "First guess of a row's height in px. Rows are measured once mounted, and again when they change.",
  },
  { name: "groupSize", type: "number", default: "32", description: "Height of a group header in px." },
  { name: "overscan", type: "number", default: "6", description: "Rows mounted beyond the visible ones, each way." },
  {
    name: "value / defaultValue",
    type: "string | null",
    description: "The chosen key.",
  },
  {
    name: "onValueChange",
    type: "(key: string | null) => void",
    description: "Makes the list a listbox: arrows, Home, End, Page Up / Down, Enter or Space.",
  },
  { name: "onItemAction", type: "(item: T, index: number) => void", description: "Click, Enter or Space on a row." },
  { name: "getItemText", type: "(item: T) => string", description: "Turns on type-ahead: letters jump to a row." },
  { name: "onEndReached", type: "() => void", description: "The last rows are in view: load the next page." },
  {
    name: "loadingMore / loading",
    type: "boolean",
    default: "false",
    description: "A spinner at the end; skeleton rows.",
  },
  { name: "empty", type: "ReactNode", default: '"Nothing here yet"', description: "What an empty list says." },
  {
    name: "ref",
    type: "Ref<VirtualListHandle>",
    description: "`scrollToIndex(index)`, `scrollToKey(key)` and the scrolling `element`.",
  },
];
