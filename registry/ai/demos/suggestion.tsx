import { Suggestion, Suggestions } from "@/registry/ai/ui/suggestion";

export default function SuggestionDemo() {
  return (
    <Suggestions className="w-80">
      <Suggestion title="Summarise this thread" description="Five bullet points, decisions first" />
      <Suggestion title="Draft a reply to Sam" />
      <Suggestion title="Find the flaky tests" description="Last 20 CI runs on main" />
    </Suggestions>
  );
}

export const props = [
  { name: "title", type: "string", description: "The follow-up; your onClick decides what to do with it." },
  { name: "description", type: "string" },
];
