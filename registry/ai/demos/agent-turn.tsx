import { type AgentTurnData, AgentTurn } from "@/registry/ai/ui/agent-turn";
import { Globe, Search } from "@/registry/core/lib/icons";

const sources = [
  { url: "https://www.tap.pt/en/flights/paris-lisbon", title: "Paris to Lisbon flights", snippet: "Direct from €39." },
  { url: "https://www.easyjet.com/en/routes/paris-lisbon", title: "easyJet Paris – Lisbon" },
];

const answer = `Two direct flights fit on Friday evening:

| Flight | Departs | Arrives | Price |
| --- | --- | --- | --- |
| TAP TP441 | 18:05 | 19:45 | **€59** |
| easyJet U24417 | 20:30 | 22:10 | €72 |

TAP is the cheaper one ([1](https://www.tap.pt/en/flights/paris-lisbon)); easyJet leaves later if you need the evening ([2](https://www.easyjet.com/en/routes/paris-lisbon)).`;

const turn: AgentTurnData = {
  key: "t1",
  running: false,
  sources,
  answer,
  meta: { usage: { tokensIn: 5120, tokensOut: 280 }, durationMs: 11_000 },
  segments: [
    {
      kind: "activity",
      key: "a",
      steps: [
        { key: "s", status: "done", icon: Search, verb: "Searched", label: '"Paris Lisbon Friday direct"', sources },
        { key: "r", status: "done", icon: Globe, verb: "Read", label: "tap.pt" },
      ],
    },
    { kind: "text", key: "t", text: answer },
  ],
};

export default function AgentTurnDemo() {
  return (
    <div className="w-full max-w-2xl">
      <AgentTurn
        turn={turn}
        agentName="Travel agent"
        isLast
        suggestions={["Book the TAP flight", "Any trains instead?", "Hotels near Alfama"]}
        onPickSuggestion={() => {}}
      />
    </div>
  );
}

export const variants = {
  Running: () => (
    <AgentTurn
      agentName="Travel agent"
      turn={{
        key: "t2",
        running: true,
        answer: "",
        segments: [
          {
            kind: "activity",
            key: "a",
            steps: [{ key: "s", status: "running", icon: Search, verb: "Searching", label: '"hotels Alfama"' }],
          },
        ],
      }}
    />
  ),
  Failed: () => (
    <AgentTurn
      turn={{
        key: "t3",
        running: false,
        answer: "",
        segments: [{ kind: "text", key: "e", failed: true, text: "The model provider timed out. Try again." }],
      }}
    />
  ),
};

export const props = [
  { name: "turn", type: "AgentTurnData", description: "{ key, segments, running, sources?, meta?, answer }" },
  { name: "agentName / avatar", type: "string / ReactNode" },
  { name: "isLast", type: "boolean", description: "Actions pinned, follow-ups shown." },
  { name: "suggestions / onPickSuggestion", type: "string[] / (text) => void" },
  { name: "onSpeak", type: "(text, signal) => Promise<void>" },
  { name: "faviconUrl", type: "(domain) => string" },
];
