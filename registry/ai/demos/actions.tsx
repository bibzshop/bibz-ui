import { Action, Actions, CopyAction } from "@/registry/ai/ui/actions";
import { RefreshCw, ThumbsDown, ThumbsUp } from "@/registry/core/lib/icons";

export default function ActionsDemo() {
  return (
    <div className="group/message max-w-md space-y-1 text-sm">
      <p>The deploy failed because the migration ran before the new column existed. Re-run it after step 2.</p>
      <Actions className="opacity-100">
        <CopyAction text="Re-run the migration after step 2." />
        <Action label="Retry">
          <RefreshCw className="size-3" />
        </Action>
        <Action label="Good answer">
          <ThumbsUp className="size-3" />
        </Action>
        <Action label="Bad answer">
          <ThumbsDown className="size-3" />
        </Action>
      </Actions>
    </div>
  );
}

export const props = [
  { name: "label", type: "string", description: "Action: accessible name and tooltip." },
  { name: "text", type: "string", description: "CopyAction: what goes to the clipboard." },
  { name: "showLabel", type: "boolean", default: "false", description: "CopyAction: show the label next to the icon." },
];
