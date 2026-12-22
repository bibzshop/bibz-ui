import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import {
  FileUpload,
  FileUploadDropzone,
  type FileUploadEntry,
  type FileUploadLayout,
  FileUploadList,
  FileUploadTrigger,
} from "@/registry/base/ui/file-upload";
import { Upload } from "@/registry/core/lib/icons";

const logo = () =>
  new File(
    [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#8a8a8a"/><circle cx="20" cy="20" r="9" fill="#e5e5e5"/></svg>',
    ],
    "logo.svg",
    { type: "image/svg+xml" },
  );
const report = () => new File([new Uint8Array(2_400_000)], "q4-report.pdf", { type: "application/pdf" });

/** A small landscape, as an SVG file: sky from `sky` to `sun`, hills in `sky`'s hue. */
const photo = (name: string, sky: number, sun: number) =>
  new File(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${sky} 46% 20%)"/><stop offset="1" stop-color="hsl(${sun} 72% 62%)"/></linearGradient></defs><rect width="320" height="320" fill="url(#g)"/><circle cx="214" cy="118" r="34" fill="hsl(${sun} 92% 86%)"/><path d="M0 236 L92 164 L172 214 L252 146 L320 192 L320 320 L0 320 Z" fill="hsl(${sky} 40% 13%)"/><path d="M0 278 L120 236 L226 270 L320 240 L320 320 L0 320 Z" fill="hsl(${sky} 44% 8%)"/></svg>`,
    ],
    name,
    { type: "image/svg+xml" },
  );

const PHOTOS: readonly [string, number, number][] = [
  ["alps.svg", 228, 24],
  ["coast.svg", 204, 168],
  ["dunes.svg", 18, 40],
  ["forest.svg", 150, 84],
  ["dusk.svg", 268, 330],
  ["fjord.svg", 196, 210],
  ["mesa.svg", 8, 28],
  ["tundra.svg", 182, 54],
];

const photos = (count: number): FileUploadEntry[] =>
  PHOTOS.slice(0, count).map(([name, sky, sun]) => ({
    id: name,
    file: photo(name, sky, sun),
    status: "done",
    progress: 100,
  }));

function LayoutDemo({
  layout,
  initial,
  max,
}: {
  layout: FileUploadLayout;
  initial: () => FileUploadEntry[];
  max?: number;
}) {
  const [files, setFiles] = React.useState(initial);
  const upload = useFakeUpload(setFiles);
  return (
    <div className="w-full max-w-md">
      <FileUpload files={files} onFilesChange={setFiles} onFilesAdd={upload} locale="en-US" maxSize={10_000_000}>
        <FileUploadDropzone />
        <FileUploadList layout={layout} max={max} />
      </FileUpload>
    </div>
  );
}

/** Fakes an upload: progress ticks in the browser, no network. */
function useFakeUpload(setFiles: React.Dispatch<React.SetStateAction<FileUploadEntry[]>>) {
  const timers = React.useRef(new Set<ReturnType<typeof setInterval>>());
  React.useEffect(() => {
    const all = timers.current;
    return () => {
      for (const t of all) clearInterval(t);
    };
  }, []);
  return (added: FileUploadEntry[]) => {
    for (const entry of added) {
      const timer = setInterval(() => {
        setFiles((files) =>
          files.map((f) => {
            if (f.id !== entry.id) return f;
            const progress = Math.min(100, (f.progress ?? 0) + 7 + Math.random() * 12);
            if (progress >= 100) {
              clearInterval(timer);
              timers.current.delete(timer);
            }
            return { ...f, progress, status: progress >= 100 ? "done" : "uploading" };
          }),
        );
      }, 250);
      timers.current.add(timer);
    }
  };
}

export default function FileUploadDemo() {
  const [files, setFiles] = React.useState<FileUploadEntry[]>(() => [
    { id: "logo", file: logo(), status: "done", progress: 100 },
    { id: "report", file: report(), status: "uploading", progress: 42 },
  ]);
  const upload = useFakeUpload(setFiles);
  // biome-ignore lint/correctness/useExhaustiveDependencies: resumes the fixture's upload once, on mount
  React.useEffect(() => upload(files.filter((f) => f.status === "uploading")), []);
  return (
    <div className="w-full max-w-md">
      <FileUpload
        files={files}
        onFilesChange={setFiles}
        onFilesAdd={upload}
        locale="en-US"
        maxSize={10_000_000}
        maxFiles={5}
      />
    </div>
  );
}

export const variants = {
  List: () => <LayoutDemo layout="list" initial={() => photos(3)} />,
  Stack: () => (
    <LayoutDemo
      layout="stack"
      initial={() => [
        { id: "report", file: report(), status: "done", progress: 100 },
        ...photos(4),
        { id: "tundra", file: photo("tundra.svg", 182, 54), status: "uploading", progress: 64 },
      ]}
    />
  ),
  Row: () => (
    <LayoutDemo
      layout="row"
      max={5}
      initial={() => [...photos(4), { id: "report", file: report(), status: "done" }, ...photos(8).slice(4)]}
    />
  ),
  "Images only": () => {
    const [files, setFiles] = React.useState<FileUploadEntry[]>([]);
    const upload = useFakeUpload(setFiles);
    return (
      <div className="w-full max-w-md">
        <FileUpload
          locale="en-US"
          accept="image/*"
          maxSize={1_000_000}
          files={files}
          onFilesChange={setFiles}
          onFilesAdd={upload}
        />
      </div>
    );
  },
  "Button only": () => (
    <div className="w-full max-w-md">
      <FileUpload multiple={false} accept=".pdf,.docx">
        <FileUploadTrigger asChild>
          <Button variant="outline" className="w-fit">
            <Upload />
            Attach a document
          </Button>
        </FileUploadTrigger>
        <FileUploadList />
      </FileUpload>
    </div>
  ),
  Disabled: () => (
    <div className="w-full max-w-md">
      <FileUpload disabled />
    </div>
  ),
};

export const props = [
  {
    name: "files / defaultFiles / onFilesChange",
    type: "FileUploadEntry[]",
    description: "{ id, file, progress?, status?, error? }; the app writes progress and status.",
  },
  {
    name: "onFilesAdd",
    type: "(added: FileUploadEntry[]) => void",
    description: "The accepted new files: upload them.",
  },
  { name: "accept", type: "string", description: 'As the input\'s: "image/*,.pdf".' },
  { name: "maxSize", type: "number", description: "Bytes. Bigger files join the list as errors." },
  { name: "maxFiles", type: "number" },
  { name: "multiple", type: "boolean", default: "true" },
  { name: "messages", type: "{ type?, size?, count? }", description: "The refusal texts." },
  {
    name: "layout",
    type: '"list" | "stack" | "row"',
    default: '"list"',
    description:
      "On FileUpload or FileUploadList. Rows with name and progress, a deck of cards that fans out on hover or focus, or overlapping thumbnails that spread.",
  },
  {
    name: "max",
    type: "number",
    default: "5",
    description: 'On FileUploadList. Row: thumbnails before "+N". Stack: cards drawn in the deck.',
  },
  { name: "locale", type: "string", description: "Formats the file sizes; the browser's by default." },
  { name: "disabled", type: "boolean", default: "false" },
];
