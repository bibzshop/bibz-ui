import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { FileUpload, type FileUploadEntry, FileUploadList, FileUploadTrigger } from "@/registry/base/ui/file-upload";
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
      <FileUpload files={files} onFilesChange={setFiles} onFilesAdd={upload} maxSize={10_000_000} maxFiles={5} />
    </div>
  );
}

export const variants = {
  "Images only": () => {
    const [files, setFiles] = React.useState<FileUploadEntry[]>([]);
    const upload = useFakeUpload(setFiles);
    return (
      <div className="w-full max-w-md">
        <FileUpload accept="image/*" maxSize={1_000_000} files={files} onFilesChange={setFiles} onFilesAdd={upload} />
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
  { name: "disabled", type: "boolean", default: "false" },
];
