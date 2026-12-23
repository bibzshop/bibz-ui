import { useCallback, useEffect, useRef, useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import type { Source } from "@/registry/ai/lib/source-utils";
import type { ActivityStep } from "@/registry/ai/ui/activity-thread";
import { AgentTurn } from "@/registry/ai/ui/agent-turn";
import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";
import type { ModelOption } from "@/registry/ai/ui/model-selector";
import { TurnActions, TurnBranches } from "@/registry/ai/ui/turn-actions";
import { UserTurn } from "@/registry/ai/ui/user-turn";
import { BookOpen, Globe, Search } from "@/registry/core/lib/icons";

const flightSources: Source[] = [
  { url: "https://www.tap.pt/en/flights/paris-lisbon", title: "Paris to Lisbon flights", snippet: "Direct from €39." },
  { url: "https://www.easyjet.com/en/routes/paris-lisbon", title: "easyJet Paris – Lisbon" },
  { url: "https://www.skyscanner.net/routes/pari/lis", title: "Cheap flights Paris – Lisbon" },
];

const flightAnswer =
  "TAP TP441 leaves at 18:05 and lands at 19:45 for **€59** ([1](https://www.tap.pt/en/flights/paris-lisbon)). easyJet has a later one at 20:30 for €72 [2](https://www.easyjet.com/en/routes/paris-lisbon).";

const history: ChatTurn[] = [
  { kind: "user", key: "u1", text: "Find me a direct flight from Paris to Lisbon on Friday evening." },
  {
    kind: "agent",
    key: "a1",
    running: false,
    sources: flightSources,
    meta: { usage: { tokensIn: 5120, tokensOut: 210 }, durationMs: 9000 },
    answer: flightAnswer,
    segments: [
      {
        kind: "activity",
        key: "x",
        steps: [
          {
            key: "s",
            status: "done",
            icon: Search,
            verb: "Searched",
            label: '"Paris Lisbon Friday direct"',
            sources: flightSources,
          },
          { key: "r", status: "done", icon: Globe, verb: "Read", label: "tap.pt" },
        ],
      },
      { kind: "text", key: "t", text: flightAnswer },
    ],
  },
];

/** What the fake agent finds for any question: a search, then a page it reads. */
const hotelSources: Source[] = [
  {
    url: "https://www.memmohotels.com/alfama",
    title: "Memmo Alfama — Design hotel in Lisbon",
    snippet: "A terrace over the Tagus, ten minutes from the cathedral.",
  },
  {
    url: "https://www.booking.com/district/pt/lisbon/alfama.html",
    title: "Hotels in Alfama, Lisbon — Friday availability",
    snippet: "214 properties, from €95 a night.",
  },
  {
    url: "https://www.timeout.com/lisbon/hotels/best-hotels-in-alfama",
    title: "The best hotels in Alfama",
    snippet: "Our pick of places to stay in Lisbon's oldest quarter.",
  },
  { url: "https://www.visitlisboa.com/en/places/alfama", title: "Alfama — Visit Lisboa" },
  { url: "https://www.tripadvisor.com/Hotels-g189158-zfn7236765-Lisbon.html", title: "Alfama hotels — Tripadvisor" },
  { url: "https://www.lonelyplanet.com/portugal/lisbon/alfama", title: "Alfama travel guide" },
];

const thinking =
  "They want somewhere to stay near Alfama on Friday, close to the TAP arrival. I'll search for current availability, then check the best-rated option's own page for the price and the terrace.";

const answer =
  "Hotels within a 10-minute walk of Alfama start around **€95** a night on Friday [2](https://www.booking.com/district/pt/lisbon/alfama.html).\n\n- **Memmo Alfama** (€180) is the best-rated, with a terrace over the river [1](https://www.memmohotels.com/alfama).\n- **Santiago de Alfama** (€165) sits in a restored 15th-century palace [3](https://www.timeout.com/lisbon/hotels/best-hotels-in-alfama).\n\nFrom the airport, the metro's red then blue line gets you there in about 35 minutes.";

const models: ModelOption[] = [
  { id: "fast", name: "Fast", provider: "Hosted", description: "Quick answers", fast: true, contextTokens: 128_000 },
  {
    id: "deep",
    name: "Deep reasoning",
    provider: "Hosted",
    description: "Plans and checks its work",
    reasoning: true,
    contextTokens: 1_000_000,
  },
  { id: "local", name: "Local 8B", provider: "Local", description: "On this device", contextTokens: 32_000 },
];

type Phase = "think" | "search" | "read" | "write" | "done";

/**
 * A fake runtime that plays a full research turn: it thinks (a streaming trace),
 * searches (sources arriving one by one), reads a page, then streams an answer
 * with citations. `stop` freezes it where it stands.
 */
function useFakeChat(initial: ChatTurn[]) {
  const [turns, setTurns] = useState(initial);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastQuestion = useRef("");
  useEffect(() => () => clearTimeout(timer.current), []);

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    setStatus("ready");
    setTurns((all) =>
      all.map((t) =>
        t.kind === "agent" && t.running
          ? {
              ...t,
              running: false,
              segments: t.segments.map((seg) =>
                seg.kind === "activity"
                  ? {
                      ...seg,
                      steps: seg.steps.map((s) => (s.status === "running" ? { ...s, status: "stopped" as const } : s)),
                    }
                  : { ...seg, streaming: false },
              ),
            }
          : t,
      ),
    );
  }, []);

  const run = useCallback((question: string, replace: boolean) => {
    clearTimeout(timer.current);
    lastQuestion.current = question;
    const key = `a${Date.now()}`;
    const thoughtWords = thinking.split(" ");
    const answerWords = answer.split(" ");
    let phase: Phase = "think";
    let thought = 0;
    let found = 0;
    let written = 0;
    const started = Date.now();

    const build = (): ChatTurn => {
      const steps: ActivityStep[] = [
        {
          key: "think",
          kind: "reasoning",
          status: phase === "think" ? "running" : "done",
          text: thoughtWords.slice(0, thought).join(" "),
        },
      ];
      if (phase !== "think")
        steps.push({
          key: "search",
          status: phase === "search" ? "running" : "done",
          icon: Search,
          verb: phase === "search" ? "Searching" : "Searched",
          label: `"${question.slice(0, 36)}"`,
          detail: phase === "search" ? undefined : `${hotelSources.length} results`,
          sources: hotelSources.slice(0, found),
        });
      if (phase === "read" || phase === "write" || phase === "done")
        steps.push({
          key: "read",
          status: phase === "read" ? "running" : "done",
          icon: BookOpen,
          verb: phase === "read" ? "Reading" : "Read",
          label: "memmohotels.com",
        });
      const text = answerWords.slice(0, written).join(" ");
      const done = phase === "done";
      return {
        kind: "agent",
        key,
        running: !done,
        sources: hotelSources.slice(0, found),
        answer: text,
        meta: done ? { usage: { tokensIn: 8_412, tokensOut: 164 }, durationMs: Date.now() - started } : undefined,
        segments: [
          { kind: "activity", key: `${key}x`, steps },
          ...(written > 0 ? [{ kind: "text" as const, key: `${key}t`, text, streaming: !done }] : []),
        ],
      };
    };

    const push = () => setTurns((all) => [...all.slice(0, -1), build()]);
    const tick = () => {
      if (phase === "think") {
        thought += 2;
        if (thought >= thoughtWords.length) phase = "search";
        push();
        timer.current = setTimeout(tick, phase === "search" ? 350 : 90);
      } else if (phase === "search") {
        found += 1;
        if (found >= hotelSources.length) phase = "read";
        push();
        timer.current = setTimeout(tick, phase === "read" ? 1100 : 380);
      } else if (phase === "read") {
        phase = "write";
        written = 1;
        push();
        timer.current = setTimeout(tick, 45);
      } else if (phase === "write") {
        written += 1;
        if (written >= answerWords.length) {
          phase = "done";
          setStatus("ready");
        }
        push();
        if (phase === "write") timer.current = setTimeout(tick, 45);
      }
    };

    setTurns((all) => {
      const base = replace
        ? all.slice(0, -1)
        : [...all, { kind: "user" as const, key: `u${Date.now()}`, text: question }];
      return [...base, { kind: "agent", key, running: true, answer: "", segments: [] }];
    });
    setStatus("submitted");
    timer.current = setTimeout(() => {
      setStatus("streaming");
      tick();
    }, 500);
  }, []);

  const send = useCallback((text: string) => run(text, false), [run]);
  const regenerate = useCallback(() => {
    if (lastQuestion.current) run(lastQuestion.current, true);
  }, [run]);
  return { turns, status, send, stop, regenerate };
}

export default function ChatDemo() {
  const chat = useFakeChat(history);
  const [model, setModel] = useState<string | undefined>("deep");
  const { send } = chat;
  // The demo asks its own follow-up, so the whole journey plays on arrival.
  useEffect(() => {
    const id = setTimeout(() => send("Hotels near Alfama on Friday night?"), 700);
    return () => clearTimeout(id);
  }, [send]);
  return (
    <Chat
      className="h-svh max-h-full"
      turns={chat.turns}
      status={chat.status}
      onSubmit={(m) => chat.send(m.text)}
      onStop={chat.stop}
      onRegenerate={chat.regenerate}
      onFeedback={() => {}}
      agentName="Travel agent"
      suggestions={["Book Memmo Alfama", "Something under €120?", "What's on in Alfama Friday?"]}
      models={models}
      selectedModelId={model}
      onSelectModel={setModel}
      attachments
      speech
      contextUsage={{ used: 46_200, total: 200_000 }}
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
            { title: "Compare two laptops", description: "For travel, under €1,500" },
            { title: "Explain a contract clause" },
            { title: "Draft a polite refund request" },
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
        onRegenerate={() => {}}
        onFeedback={() => {}}
        turn={{
          key: "t1",
          running: false,
          sources: flightSources,
          answer: flightAnswer,
          meta: { usage: { tokensIn: 5120, tokensOut: 210 }, durationMs: 9000 },
          segments: [
            {
              kind: "activity",
              key: "a",
              steps: [
                {
                  key: "s",
                  status: "done",
                  icon: Search,
                  verb: "Searched",
                  label: '"Paris Lisbon Friday"',
                  sources: flightSources,
                },
              ],
            },
            { kind: "text", key: "t", text: flightAnswer },
          ],
        }}
      />
    </div>
  ),
  "Turn actions": () => {
    const [branch, setBranch] = useState(1);
    return (
      <div className="space-y-2 p-6 text-sm">
        <p>Friday's cheapest direct flight is TAP at 18:05, €59.</p>
        <TurnActions
          pinned
          answer="Friday's cheapest direct flight is TAP at 18:05, €59."
          meta={{ usage: { tokensIn: 4210, tokensOut: 312 }, durationMs: 14_000 }}
          onRegenerate={() => {}}
          onFeedback={() => {}}
        >
          <TurnBranches current={branch} total={3} onChange={setBranch} />
        </TurnActions>
      </div>
    );
  },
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
  { name: "onStop", type: "() => void", description: "The send button turns into stop while it streams." },
  { name: "queue", type: "boolean", default: "false", description: "Enter sends while an answer streams too." },
  { name: "onRegenerate", type: "() => void", description: "Regenerate the last answer." },
  { name: "onFeedback", type: '(turnKey, "up" | "down" | null) => void', description: "Thumbs under each answer." },
  { name: "suggestions / starters", type: "string[] / ChatStarter[]" },
  { name: "models / selectedModelId / onSelectModel", type: "ModelOption[] / string / (id) => void" },
  { name: "attachments / speech", type: "boolean", default: "false" },
  { name: "header / emptyState", type: "ReactNode" },
];
