import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ChoiceDialog, ConfirmDialog, ConfirmHost, choose, confirm } from "@/registry/base/ui/confirm-dialog";

function Result({ children }: { children: React.ReactNode }) {
  return (
    <p data-testid="confirm-result" className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
      {children}
    </p>
  );
}

export default function ConfirmDialogDemo() {
  const [result, setResult] = React.useState("Nothing asked yet.");
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="destructive"
          onClick={async () => {
            const ok = await confirm({
              title: "Delete “Q3 report”?",
              description: "The file and its 4 comments go to the trash for 30 days.",
              tone: "danger",
              confirmLabel: "Delete",
            });
            setResult(ok ? "Deleted." : "Kept.");
          }}
        >
          Delete file
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            const choice = await choose({
              title: "Edit a recurring event",
              options: [
                { value: "one", label: "This event" },
                { value: "following", label: "This and following events" },
                { value: "all", label: "All events", description: "Past occurrences change too." },
              ],
            });
            setResult(choice ? `Chose “${choice}”.` : "Cancelled.");
          }}
        >
          Edit recurring event
        </Button>
      </div>
      <Result>{result}</Result>
      <ConfirmHost />
    </div>
  );
}

export const variants = {
  "Typed confirmation": () => (
    <ConfirmDialog
      title="Delete the workspace?"
      description="Every project, file and member goes with it. This cannot be undone."
      tone="danger"
      confirmLabel="Delete workspace"
      confirmationText="DELETE"
    >
      <Button variant="destructive">Delete workspace</Button>
    </ConfirmDialog>
  ),
  "Async confirm": () => (
    <ConfirmDialog
      title="Publish the release?"
      description="The button waits for the work to finish."
      confirmLabel="Publish"
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1200))}
    >
      <Button>Publish</Button>
    </ConfirmDialog>
  ),
  "Choice, declarative": () => (
    <ChoiceDialog
      title="Leave without saving?"
      options={[
        { value: "save", label: "Save and leave" },
        { value: "discard", label: "Discard changes", tone: "danger" },
      ]}
    >
      <Button variant="outline">Leave</Button>
    </ChoiceDialog>
  ),
};

export const props = [
  { name: "confirm(options)", type: "Promise<boolean>", description: "Imperative; needs one <ConfirmHost /> mounted." },
  { name: "choose({ options })", type: "Promise<value | null>", description: "Several answers; null when cancelled." },
  { name: "title / description", type: "ReactNode" },
  { name: "tone", type: '"default" | "danger"', default: '"default"' },
  { name: "confirmLabel / cancelLabel", type: "string", default: '"Confirm" / "Cancel"' },
  { name: "icon", type: "ReactNode | false", description: "Replaces the tone's mark." },
  { name: "confirmationText", type: "string", description: 'Typed before confirming, e.g. "DELETE".' },
  { name: "onConfirm", type: "() => void | Promise<void>", description: "Declarative; a promise keeps it busy." },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void" },
];
