import * as React from "react";
import { DUNES, LAKE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { type FileItem, type FileKind, FileManager } from "@/registry/blocks/ui/file-manager";

export const layout = "fullscreen";

const HOUR = 3_600_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR);
const MB = 1_000_000;

const ITEMS: FileItem[] = [
  { id: "brand", name: "Brand", kind: "folder", parentId: null, updatedAt: ago(30), owner: "Inès" },
  { id: "launch", name: "Launch 4.2", kind: "folder", parentId: null, updatedAt: ago(3), owner: "Camille" },
  { id: "research", name: "Research", kind: "folder", parentId: null, updatedAt: ago(200), owner: "Hugo" },
  { id: "photos", name: "Photos", kind: "folder", parentId: "launch", updatedAt: ago(50), owner: "Inès" },
  { id: "press", name: "Press kit", kind: "folder", parentId: "launch", updatedAt: ago(90), owner: "Inès" },
  {
    id: "hero",
    name: "hero-lake.png",
    kind: "image",
    parentId: "launch",
    size: 3.4 * MB,
    updatedAt: ago(1),
    owner: "Inès",
    thumbnail: <Picture src={LAKE} alt="" radius="none" />,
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
    name: "dunes-morning.png",
    kind: "image",
    parentId: "launch",
    size: 2.8 * MB,
    updatedAt: ago(28),
    owner: "Inès",
    thumbnail: <Picture src={DUNES} alt="" radius="none" />,
  },
  {
    id: "teaser",
    name: "teaser-15s.mp4",
    kind: "video",
    parentId: "launch",
    size: 48 * MB,
    updatedAt: ago(31),
    owner: "Nadia",
    thumbnail: <Picture src={STAIRS} alt="" radius="none" />,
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
    name: "stairs.png",
    kind: "image",
    parentId: "photos",
    size: 4.1 * MB,
    updatedAt: ago(50),
    owner: "Inès",
    thumbnail: <Picture src={STAIRS} alt="" radius="none" />,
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
