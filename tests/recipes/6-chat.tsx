/**
 * Chat screen: the `chat` template driven by your own runtime
 * Add: chat
 * `Chat` holds only the draft. You own `turns` and `status`: stream by replacing the last agent turn, stop with `onStop`, show a failure as a `failed` segment. Smaller needs: `conversation`, `message`, `prompt-input`; sessions, models and approvals: the `chatbot` template.
 */
import * as React from "react";
import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";

/** Stands in for your model: replace it with the chunks of its stream. */
async function* reply(prompt: string, signal: AbortSignal) {
  for (const word of `You said: ${prompt}`.split(" ")) {
    if (signal.aborted) return;
    await new Promise((resolve) => setTimeout(resolve, 40));
    yield `${word} `;
  }
}

export default function ChatScreen() {
  const [turns, setTurns] = React.useState<ChatTurn[]>([]);
  const [status, setStatus] = React.useState<ChatStatus>("ready");
  const running = React.useRef<AbortController | null>(null);

  async function send(text: string) {
    const key = crypto.randomUUID();
    const agent = (answer: string, state: { running?: boolean; failed?: boolean } = {}): ChatTurn => ({
      kind: "agent",
      key,
      running: state.running ?? false,
      answer,
      segments: [{ kind: "text", key: `${key}-text`, text: answer, streaming: state.running, failed: state.failed }],
    });
    const replace = (turn: ChatTurn) => setTurns((all) => [...all.slice(0, -1), turn]);
    const controller = new AbortController();
    running.current = controller;
    setTurns((all) => [...all, { kind: "user", key: `${key}-user`, text }, agent("", { running: true })]);
    setStatus("streaming");
    let answer = "";
    try {
      for await (const piece of reply(text, controller.signal)) {
        answer += piece;
        replace(agent(answer, { running: true }));
      }
      replace(agent(answer));
      setStatus("ready");
    } catch {
      replace(agent("The connection dropped. Send it again.", { failed: true }));
      setStatus("error");
    }
  }

  return (
    <Chat
      className="h-dvh"
      turns={turns}
      status={status}
      onSubmit={(message) => send(message.text)}
      onStop={() => running.current?.abort()}
      agentName="Assistant"
      starters={[{ title: "Summarize my week" }, { title: "Draft a reply" }]}
    />
  );
}
