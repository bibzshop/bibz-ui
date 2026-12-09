import { CsvImport, SAMPLE_CSV_DATA } from "@/registry/blocks/ui/csv-import";

export const layout = "padded";

export default function CsvImportDemo() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <CsvImport />
    </div>
  );
}

export const variants = {
  "Step 2 — Column matching": () => (
    <div className="mx-auto w-full max-w-4xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={2} />
    </div>
  ),
  "Step 3 — Validation issues": () => (
    <div className="mx-auto w-full max-w-4xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={3} />
    </div>
  ),
  "Step 4 — Stamped summary": () => (
    <div className="mx-auto w-full max-w-4xl">
      <CsvImport defaultCsv={SAMPLE_CSV_DATA} defaultStep={4} />
    </div>
  ),
};

export const props = [
  {
    name: "fields",
    type: "CsvFieldSpec[]",
    default: "DEFAULT_CSV_FIELDS",
    description: "Destination fields with required flag, validation type, and auto-match aliases.",
  },
  {
    name: "sampleCsv",
    type: "string",
    default: "SAMPLE_CSV_DATA",
    description: "Fixture CSV populated when clicking 'Load sample CSV'.",
  },
  {
    name: "defaultCsv",
    type: "string",
    default: '""',
    description: "Initial CSV text loaded into the importer.",
  },
  {
    name: "defaultStep",
    type: "1 | 2 | 3 | 4",
    default: "1",
    description: "Initial step of the 4-step import wizard.",
  },
  {
    name: "onComplete",
    type: "(summary: CsvImportSummary) => void",
    description: "Fires after import finishes with imported rows and skipped count.",
  },
];
