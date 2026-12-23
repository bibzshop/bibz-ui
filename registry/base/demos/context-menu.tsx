import * as React from "react";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/registry/base/ui/context-menu";
import { Copy, FileText, Folder, FolderPlus, Pencil, Trash2 } from "@/registry/core/lib/icons";

const files = [
  { name: "Contracts", icon: Folder, meta: "12 files" },
  { name: "Invoices", icon: Folder, meta: "48 files" },
  { name: "Brand guide.pdf", icon: FileText, meta: "4.2 MB" },
  { name: "Roadmap.md", icon: FileText, meta: "6 KB" },
];

export default function ContextMenuDemo() {
  const [selected, setSelected] = React.useState("Invoices");
  const [starred, setStarred] = React.useState(["Roadmap.md"]);
  return (
    <div className="w-full max-w-sm">
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <ul className="rounded-(--card-radius) border bg-card p-1 shadow-(--card-shadow)">
            {files.map(({ name, icon: Icon, meta }) => (
              <li
                key={name}
                data-selected={selected === name || undefined}
                onContextMenu={() => setSelected(name)}
                className="flex h-10 items-center gap-3 rounded-[calc(var(--card-radius)-4px)] px-3 text-sm select-none data-selected:bg-accent data-selected:text-accent-foreground"
              >
                <Icon className="size-4 text-muted-foreground" />
                <span className="font-medium">{name}</span>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">{meta}</span>
              </li>
            ))}
          </ul>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-52">
          <ContextMenuItem>
            <Pencil /> Rename <ContextMenuShortcut>↵</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            <Copy /> Duplicate <ContextMenuShortcut>⌘D</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <FolderPlus /> Move to
            </ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>Contracts</ContextMenuItem>
              <ContextMenuItem>Archive</ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem>New folder…</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem
            checked={starred.includes(selected)}
            onCheckedChange={(on) =>
              setStarred((list) => (on ? [...list, selected] : list.filter((name) => name !== selected)))
            }
          >
            Starred
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive">
            <Trash2 /> Move to trash <ContextMenuShortcut>⌫</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Right-click a file, or hold it on a touch screen.
      </p>
    </div>
  );
}

export const props = [
  { name: "variant", type: '"default" | "destructive"', default: '"default"', description: "On ContextMenuItem." },
  {
    name: "inset",
    type: "boolean",
    default: "false",
    description: "On Item, Label and SubTrigger: lines the text up with rows that have an icon.",
  },
  { name: "onSelect", type: "(event: Event) => void", description: "On ContextMenuItem: the action." },
];
