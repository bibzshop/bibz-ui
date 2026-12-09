import { DEFAULT_ENV_ENTRIES, EnvEditor } from "@/registry/blocks/ui/env-editor";

export const layout = "padded";

export default function EnvEditorDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <EnvEditor />
    </div>
  );
}

export const variants = {
  "With validation warnings": () => (
    <div className="mx-auto w-full max-w-5xl">
      <EnvEditor
        defaultValue={[
          ...DEFAULT_ENV_ENTRIES.slice(0, 2),
          {
            id: "dup-1",
            key: "DATABASE_URL",
            value: "postgres://staging:pass@db.internal:5432/staging",
            scopes: ["production"],
            secret: true,
            updatedAt: "Just now",
          },
          {
            id: "bad-1",
            key: "invalid-key-name",
            value: "true",
            scopes: ["development"],
            secret: false,
            updatedAt: "Just now",
          },
        ]}
      />
    </div>
  ),
  "Read-only audit": () => (
    <div className="mx-auto w-full max-w-5xl">
      <EnvEditor
        readOnly
        title="Production snapshot"
        description="Read-only environment audit; secrets stay veiled until revealed."
      />
    </div>
  ),
  Empty: () => (
    <div className="mx-auto w-full max-w-5xl">
      <EnvEditor defaultValue={[]} />
    </div>
  ),
};

export const props = [
  {
    name: "value / defaultValue",
    type: "EnvEntry[]",
    default: "DEFAULT_ENV_ENTRIES",
    description: "Controlled or initial list of scoped environment variables.",
  },
  {
    name: "onChange",
    type: "(entries: EnvEntry[]) => void",
    description: "Fires whenever variables are added, edited, imported, or deleted.",
  },
  {
    name: "title",
    type: "string",
    default: '"Environment variables"',
    description: "Heading displayed at the top of the manager.",
  },
  {
    name: "description",
    type: "string",
    description: "Subtitle explaining the scope or deployment target.",
  },
  {
    name: "readOnly",
    type: "boolean",
    default: "false",
    description: "Locks edits and deletions while keeping reveal and copy actions active.",
  },
];
