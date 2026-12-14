import * as React from "react";

import { type SwipeAction, SwipeActions } from "@/registry/base/ui/swipe-actions";
import { Archive, Mail, Pin, Trash2 } from "@/registry/core/lib/icons";

const MAIL = [
  { id: "1", from: "Ada Lovelace", subject: "Notes on the analytical engine", time: "09:12" },
  { id: "2", from: "Grace Hopper", subject: "Re: compiler meeting moved to Thursday", time: "08:40" },
  { id: "3", from: "Alan Turing", subject: "Draft — on computable numbers", time: "Yesterday" },
  { id: "4", from: "Katherine Johnson", subject: "Trajectory figures for review", time: "Mon" },
];

const ACTIONS: SwipeAction[] = [
  { value: "delete", label: "Delete", icon: <Trash2 />, side: "end", tone: "danger" },
  { value: "archive", label: "Archive", icon: <Archive />, side: "end", tone: "neutral" },
  { value: "pin", label: "Pin", icon: <Pin />, side: "start", tone: "warning" },
  { value: "unread", label: "Unread", icon: <Mail />, side: "start", tone: "info" },
];

export default function SwipeActionsDemo() {
  const [rows, setRows] = React.useState(MAIL);
  const [pinned, setPinned] = React.useState<string[]>([]);
  return (
    <div className="w-full max-w-md overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow) surface-raised">
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <SwipeActions
            asChild
            key={row.id}
            actions={ACTIONS}
            onAction={async (value) => {
              await new Promise((resolve) => setTimeout(resolve, 250));
              if (value === "delete" || value === "archive") setRows((r) => r.filter((x) => x.id !== row.id));
              if (value === "pin")
                setPinned((p) => (p.includes(row.id) ? p.filter((x) => x !== row.id) : [...p, row.id]));
            }}
            labels={{ announce: (a) => `${a.label}: ${row.subject}` }}
          >
            <li>
              <div className="grid gap-0.5 px-4 py-3">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex items-center gap-1.5 font-medium">
                    {pinned.includes(row.id) ? <Pin className="size-3.5 text-warning-ink dark:text-warning" /> : null}
                    {row.from}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{row.time}</span>
                </div>
                <p className="truncate text-sm text-muted-foreground">{row.subject}</p>
              </div>
            </li>
          </SwipeActions>
        ))}
        {rows.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-muted-foreground">Inbox zero.</li>
        ) : null}
      </ul>
      <p className="border-t border-line px-4 py-2 text-xs text-muted-foreground">
        Swipe or drag a row; Shift+←/→ on a focused row; or use the … menu.
      </p>
    </div>
  );
}

export const variants = {
  "One action, no menu": () => (
    <div className="w-full max-w-sm overflow-hidden rounded-(--card-radius) border border-line">
      <SwipeActions menu={false} actions={[{ value: "done", label: "Done", side: "start", tone: "success" }]}>
        <p className="px-4 py-3 text-sm">Water the plants</p>
      </SwipeActions>
    </div>
  ),
};

export const props = [
  {
    name: "actions",
    type: '{ value, label, icon?, side: "start" | "end", tone? }[]',
    description: "end is revealed by swiping left; a full swipe runs the side's first action.",
  },
  {
    name: "onAction",
    type: "(value) => void | Promise<void>",
    description: "The row waits for a promise, then closes.",
  },
  { name: "menu", type: "boolean", default: "true", description: "A … button with every action (no gesture needed)." },
  { name: "labels", type: "{ more?, announce?(action) }", description: 'Default announcement: "<label> done".' },
  { name: "asChild", type: "boolean", default: "false", description: "Render as your own li." },
  { name: "disabled", type: "boolean", default: "false" },
];
