import { UserTurn } from "@/registry/ai/ui/user-turn";

export default function UserTurnDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <UserTurn text="Find me a **direct** flight from Paris to Lisbon on Friday evening, under €80." />
    </div>
  );
}

export const props = [
  { name: "text", type: "string", description: "Markdown." },
  { name: "copyLabel / copiedLabel", type: "string", default: '"Copy" / "Copied"' },
];
