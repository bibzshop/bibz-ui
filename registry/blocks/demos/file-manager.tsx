import * as React from "react";
import { type FileItem, type FileKind, FileManager } from "@/registry/blocks/ui/file-manager";

export const layout = "fullscreen";

const HOUR = 3_600_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR);
const MB = 1_000_000;

/** A small landscape in the theme's own colours, where a photo would be. */
function Scene({ sky, sun, land, front, x = 210 }: Record<"sky" | "sun" | "land" | "front", number> & { x?: number }) {
  const c = (n: number) => `var(--chart-${n})`;
  return (
    <svg viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="320" height="240" fill={c(sky)} opacity=".28" />
      <circle cx={x} cy="86" r="34" fill={c(sun)} opacity=".9" />
      <path d="M0 158 C60 110 108 126 156 150 S262 112 320 140 V240 H0Z" fill={c(land)} opacity=".55" />
      <path d="M0 196 C74 160 142 206 208 184 S290 176 320 190 V240 H0Z" fill={c(front)} opacity=".85" />
    </svg>
  );
}

const ITEMS: FileItem[] = [
  { id: "brand", name: "Brand", kind: "folder", parentId: null, updatedAt: ago(30), owner: "Inès" },
  { id: "launch", name: "Launch 4.2", kind: "folder", parentId: null, updatedAt: ago(3), owner: "Camille" },
  { id: "research", name: "Research", kind: "folder", parentId: null, updatedAt: ago(200), owner: "Hugo" },
  { id: "photos", name: "Photos", kind: "folder", parentId: "launch", updatedAt: ago(50), owner: "Inès" },
  { id: "press", name: "Press kit", kind: "folder", parentId: "launch", updatedAt: ago(90), owner: "Inès" },
  {
    id: "hero",
    name: "hero-evening.png",
    kind: "image",
    parentId: "launch",
    size: 3.4 * MB,
    updatedAt: ago(1),
    owner: "Inès",
    thumbnail: <Scene sky={1} sun={2} land={4} front={1} />,
  },
  {
    id: "announce",
    name: "Announcement.md",
    kind: "document",
    parentId: "launch",
    size: 14_200,
    updatedAt: ago(3),
    owner: "Camille",
  },
  {
    id: "budget",
    name: "Budget.xlsx",
    kind: "sheet",
    parentId: "launch",
    size: 88_000,
    updatedAt: ago(26),
    owner: "Hugo",
  },
  {
    id: "field",
    name: "field-morning.png",
    kind: "image",
    parentId: "launch",
    size: 2.8 * MB,
    updatedAt: ago(28),
    owner: "Inès",
    thumbnail: <Scene sky={3} sun={2} land={3} front={5} x={96} />,
  },
  {
    id: "teaser",
    name: "teaser-15s.mp4",
    kind: "video",
    parentId: "launch",
    size: 48 * MB,
    updatedAt: ago(31),
    owner: "Nadia",
  },
  { id: "embed", name: "embed.tsx", kind: "code", parentId: "launch", size: 3_900, updatedAt: ago(52), owner: "Hugo" },
  {
    id: "voice",
    name: "voiceover-take-3.wav",
    kind: "audio",
    parentId: "launch",
    size: 21 * MB,
    updatedAt: ago(74),
    owner: "Nadia",
  },
  {
    id: "faq",
    name: "Questions we will get.md",
    kind: "document",
    parentId: "launch",
    size: 9_100,
    updatedAt: ago(98),
    owner: "Camille",
  },
  {
    id: "coast",
    name: "coast.png",
    kind: "image",
    parentId: "photos",
    size: 4.1 * MB,
    updatedAt: ago(50),
    owner: "Inès",
    thumbnail: <Scene sky={5} sun={4} land={1} front={3} x={150} />,
  },
  {
    id: "logo",
    name: "logo.zip",
    kind: "archive",
    parentId: "brand",
    size: 1.2 * MB,
    updatedAt: ago(30),
    owner: "Inès",
  },
  {
    id: "notes",
    name: "Interview notes.md",
    kind: "document",
    parentId: "research",
    size: 41_000,
    updatedAt: ago(200),
    owner: "Hugo",
  },
];

const kindOf = (file: File): FileKind =>
  file.type.startsWith("image/")
    ? "image"
    : file.type.startsWith("audio/")
      ? "audio"
      : file.type.startsWith("video/")
        ? "video"
        : /\.(xlsx?|csv)$/.test(file.name)
          ? "sheet"
          : /\.(zip|gz)$/.test(file.name)
            ? "archive"
            : "document";

function LiveFiles({ view }: { view?: "grid" | "list" }) {
  const [items, setItems] = React.useState(ITEMS);
  const [folder, setFolder] = React.useState<string | null>("launch");
  const next = React.useRef(0);
  const uploading = items.some((item) => item.progress !== undefined);

  // A made-up server: each file on its way moves a little, then lands.
  React.useEffect(() => {
    if (!uploading) return;
    const timer = setInterval(
      () =>
        setItems((all) =>
          all.map(({ progress, ...item }) =>
            progress === undefined || progress >= 90 ? item : { ...item, progress: progress + 10 },
          ),
        ),
      220,
    );
    return () => clearInterval(timer);
  }, [uploading]);

  const id = () => `new-${next.current++}`;
  return (
    <FileManager
      items={items}
      folder={folder}
      onFolderChange={setFolder}
      defaultView={view}
      locale="en-US"
      onUpload={(files, parentId) =>
        setItems((all) => [
          ...files.map((file) => ({
            id: id(),
            name: file.name,
            kind: kindOf(file),
            parentId,
            size: file.size,
            updatedAt: new Date(),
            owner: "You",
            progress: 0,
          })),
          ...all,
        ])
      }
      onCreateFolder={(parentId) =>
        setItems((all) => [
          { id: id(), name: "New folder", kind: "folder", parentId, updatedAt: new Date(), owner: "You" },
          ...all,
        ])
      }
      onDownload={() => {}}
      onMove={(ids, parentId) =>
        setItems((all) => all.map((item) => (ids.includes(item.id) ? { ...item, parentId } : item)))
      }
      onDelete={(ids) => setItems((all) => all.filter((item) => !ids.includes(item.id)))}
    />
  );
}

export default function FileManagerDemo() {
  return <LiveFiles />;
}

const frame = "h-[30rem] w-full overflow-hidden rounded-(--card-radius) border border-line";

export const variants = {
  List: () => (
    <div className={frame}>
      <LiveFiles view="list" />
    </div>
  ),
  "Empty folder": () => (
    <div className={frame}>
      <FileManager items={[]} rootLabel="Launch 4.2" onUpload={() => {}} />
    </div>
  ),
  Loading: () => (
    <div className={frame}>
      <FileManager items={[]} loading />
    </div>
  ),
  Error: () => (
    <div className={frame}>
      <FileManager items={[]} error="You no longer have access to this folder." onRetry={() => {}} />
    </div>
  ),
};

export const props = [
  {
    name: "items",
    type: "FileItem[]",
    description:
      "Flat: `id`, `name`, `kind`, `parentId`, `size`, `updatedAt`, `owner`, `thumbnail`, `progress`, `error`.",
  },
  { name: "rootLabel", type: "string", default: '"Files"' },
  {
    name: "folder / defaultFolder / onFolderChange",
    type: "string | null",
    default: "null",
    description: "`null` is the root.",
  },
  { name: "view / defaultView / onViewChange", type: '"grid" | "list"', default: '"grid"' },
  {
    name: "onUpload",
    type: "(files, folderId) => void",
    description: "From the button or a drop. Send back items with `progress`.",
  },
  {
    name: "onCreateFolder / onDownload / onMove / onDelete",
    type: "function",
    description: "Each action shows only when it has its callback; they get the ids of the selection.",
  },
  { name: "accept", type: "string", description: "The kinds the file dialog offers." },
  { name: "loading / error / onRetry", type: "boolean / ReactNode / () => void" },
  { name: "locale", type: "string", default: "the browser's", description: "Sizes and dates." },
];
