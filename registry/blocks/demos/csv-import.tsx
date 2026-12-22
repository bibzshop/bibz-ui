import { CsvImport, SAMPLE_CSV_DATA } from "@/registry/blocks/ui/csv-import";

export const layout = "padded";

const send = () => new Promise<void>((resolve) => setTimeout(resolve, 1400));

export default function CsvImportDemo() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <CsvImport onImport={send} />
    </div>
  );
}

export const variants = {
  "Match columns": () => (
    <div className="mx-auto w-full max-w-3xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={2} onImport={send} />
    </div>
  ),
  "Check rows": () => (
    <div className="mx-auto w-full max-w-3xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={3} onImport={send} />
    </div>
  ),
  "Import fails": () => (
    <div className="mx-auto w-full max-w-3xl">
      <CsvImport
        defaultCsv={SAMPLE_CSV_DATA}
        defaultStep={3}
        onImport={() => new Promise((_, reject) => setTimeout(() => reject(new Error("The workspace is full.")), 700))}
      />
    </div>
  ),
  Imported: () => (
    <div className="mx-auto w-full max-w-3xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={4} />
    </div>
  ),
};

export const props = [
  {
    name: "fields",
    type: "CsvFieldSpec[]",
    default: "DEFAULT_CSV_FIELDS",
    description: "What you accept: key, label, required, type (text, email, number, enum) and the names it may have.",
  },
  {
    name: "onImport",
    type: "(records) => Promise<void> | void",
    description: "Sends the accepted records. The block shows the wait, and the reason when it rejects.",
  },
  {
    name: "onComplete",
    type: "(summary: CsvImportSummary) => void",
    description: "Called after a successful import with the records and the number of rows left out.",
  },
  {
    name: "sampleCsv",
    type: "string",
    default: "SAMPLE_CSV_DATA",
    description: "Loaded by “Try a sample file”; an empty string hides it.",
  },
  { name: "defaultCsv", type: "string", default: '""', description: "Text loaded at the start." },
  { name: "defaultStep", type: "1 | 2 | 3 | 4", default: "1", description: "First step shown." },
];
