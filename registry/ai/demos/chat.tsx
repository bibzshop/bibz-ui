import { useEffect, useRef, useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import { AgentTurn } from "@/registry/ai/ui/agent-turn";
import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";
import type { ModelOption } from "@/registry/ai/ui/model-selector";
import { TurnActions } from "@/registry/ai/ui/turn-actions";
import { UserTurn } from "@/registry/ai/ui/user-turn";
import { Globe, Search } from "@/registry/core/lib/icons";

const sources = [
  { url: "https://www.tap.pt/en/flights/paris-lisbon", title: "Paris to Lisbon flights", snippet: "Direct from €39." },
  { url: "https://www.easyjet.com/en/routes/paris-lisbon", title: "easyJet Paris – Lisbon" },
  { url: "https://www.skyscanner.net/routes/pari/lis", title: "Cheap flights Paris – Lisbon" },
];

const history: ChatTurn[] = [
  { kind: "user", key: "u1", text: "Find me a direct flight from Paris to Lisbon on Friday evening." },
  {
    kind: "agent",
    key: "a1",
    running: false,
    sources,
    meta: { usage: { tokensIn: 5120, tokensOut: 210 }, durationMs: 9000 },
    answer:
      "TAP TP441 leaves at 18:05 and lands at 19:45 for **€59** ([1](https://www.tap.pt/en/flights/paris-lisbon)). easyJet has a later one at 20:30 for €72.",
    segments: [
      {
        kind: "activity",
        key: "x",
        steps: [
          { key: "s", status: "done", icon: Search, verb: "Searched", label: '"Paris Lisbon Friday direct"', sources },
          { key: "r", status: "done", icon: Globe, verb: "Read", label: "tap.pt" },
        ],
      },
      {
        kind: "text",
        key: "t",
        text: "TAP TP441 leaves at 18:05 and lands at 19:45 for **€59** ([1](https://www.tap.pt/en/flights/paris-lisbon)). easyJet has a later one at 20:30 for €72.",
      },
    ],
  },
];

const reply =
  "Hotels within a 10-minute walk of Alfama start around **€95** a night on Friday. The best-rated is *Memmo Alfama* (€180), with a terrace over the river.";

const models: ModelOption[] = [
  { id: "fast", name: "Fast", description: "small-model-v3", contextTokens: 128_000 },
  { id: "deep", name: "Deep reasoning", description: "large-model-v5", contextTokens: 1_000_000 },
];

/** A fake runtime: searches for a second, then streams the reply word by word. */
function useFakeChat(initial: ChatTurn[]) {
  const [turns, setTurns] = useState(initial);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const stop = () => {
    clearInterval(timer.current);
    setStatus("ready");
    setTurns((all) => all.map((t) => (t.kind === "agent" && t.running ? { ...t, running: false } : t)));
  };

  const send = (text: string) => {
    const key = `a${Date.now()}`;
    const words = reply.split(" ");
    let shown = 0;
    const turnOf = (done: boolean): ChatTurn => {
      const answer = words.slice(0, shown).join(" ");
      return {
        kind: "agent",
        key,
        running: !done,
        answer,
        segments: [
          {
            kind: "activity",
            key: `${key}x`,
            steps: [
              {
                key: "s",
                status: shown > 0 ? "done" : "running",
                icon: Search,
                verb: shown > 0 ? "Searched" : "Searching",
                label: `"${text.slice(0, 40)}"`,
              },
            ],
          },
          ...(shown > 0 ? [{ kind: "text" as const, key: `${key}t`, text: answer, streaming: !done }] : []),
        ],
      };
    };
    setTurns((all) => [...all, { kind: "user", key: `u${Date.now()}`, text }, turnOf(false)]);
    setStatus("streaming");
    let tick = 0;
    timer.current = setInterval(() => {
      tick += 1;
      if (tick < 8) return;
      shown += 1;
      const done = shown >= words.length;
      setTurns((all) => [...all.slice(0, -1), turnOf(done)]);
      if (done) {
        clearInterval(timer.current);
        setStatus("ready");
      }
    }, 120);
  };

  return { turns, status, send, stop };
}

export default function ChatDemo() {
  const chat = useFakeChat(history);
  const [model, setModel] = useState<string | undefined>();
  return (
    <Chat
      turns={chat.turns}
      status={chat.status}
      onSubmit={(m) => chat.send(m.text)}
      onStop={chat.stop}
      agentName="Travel agent"
      suggestions={["Hotels near Alfama", "Any trains instead?"]}
      models={models}
      selectedModelId={model}
      onSelectModel={setModel}
      attachments
      speech
    />
  );
}

export const variants = {
  Empty: () => {
    const chat = useFakeChat([]);
    return (
      <div className="h-[30rem]">
        <Chat
          turns={chat.turns}
          status={chat.status}
          onSubmit={(m) => chat.send(m.text)}
          onStop={chat.stop}
          starters={[
            { title: "Plan a weekend in Lisbon", description: "Flights, hotel, three things to do" },
            { title: "Compare two laptops" },
          ]}
        />
      </div>
    );
  },
  // The parts the chat is made of, usable on their own.
  "User turn": () => (
    <div className="flex w-full max-w-2xl flex-col p-6">
      <UserTurn text="Find me a **direct** flight from Paris to Lisbon on Friday evening, under €80." />
    </div>
  ),
  "Agent turn": () => (
    <div className="w-full max-w-2xl p-6">
      <AgentTurn
        agentName="Travel agent"
        isLast
        suggestions={["Book the TAP flight", "Any trains instead?"]}
        onPickSuggestion={() => {}}
        turn={{
          key: "t1",
          running: false,
          sources,
          answer: "TAP TP441 leaves at 18:05 and costs **€59**.",
          segments: [
            {
              kind: "activity",
              key: "a",
              steps: [
                { key: "s", status: "done", icon: Search, verb: "Searched", label: '"Paris Lisbon Friday"', sources },
              ],
            },
            { kind: "text", key: "t", text: "TAP TP441 leaves at 18:05 and costs **€59**." },
          ],
        }}
      />
    </div>
  ),
  "Turn actions": () => (
    <div className="space-y-2 p-6 text-sm">
      <p>Friday's cheapest direct flight is TAP at 18:05, €59.</p>
      <TurnActions
        pinned
        answer="Friday's cheapest direct flight is TAP at 18:05, €59."
        meta={{ usage: { tokensIn: 4210, tokensOut: 312 }, durationMs: 14_000 }}
      />
    </div>
  ),
};

export const layout = "fullscreen";

export const props = [
  {
    name: "turns",
    type: "ChatTurn[]",
    description: 'User turns { kind: "user", key, text } and agent turns (AgentTurnData).',
  },
  { name: "status", type: '"ready" | "submitted" | "streaming" | "error"' },
  { name: "onSubmit", type: "({ text, files }) => void | Promise<void>" },
  { name: "onStop", type: "() => void" },
  { name: "suggestions / starters", type: "string[] / ChatStarter[]" },
  { name: "models / selectedModelId / onSelectModel", type: "ModelOption[] / string / (id) => void" },
  { name: "attachments / speech", type: "boolean", default: "false" },
  { name: "header / emptyState", type: "ReactNode" },
];
