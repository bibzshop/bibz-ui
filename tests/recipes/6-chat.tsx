/**
 * Chat screen: the `chat` template driven by your own runtime
 * Add: chat
 * `Chat` holds only the draft. You own `turns` and `status`; stream by replacing the last agent turn. Smaller needs: `conversation`, `message`, `prompt-input`.
 */
import * as React from "react";
import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";

export default function ChatScreen() {
  const [turns, setTurns] = React.useState<ChatTurn[]>([]);
  const [status, setStatus] = React.useState<ChatStatus>("ready");

  async function send(text: string) {
    const key = crypto.randomUUID();
    const agent = (answer: string, running: boolean): ChatTurn => ({
      kind: "agent",
      key,
      running,
      answer,
      segments: [{ kind: "text", key: `${key}-text`, text: answer, streaming: running }],
    });
    setTurns((all) => [...all, { kind: "user", key: `${key}-user`, text }, agent("", true)]);
    setStatus("streaming");
    let answer = "";
    for (const word of `You said: ${text}`.split(" ")) {
      answer += `${word} `; // replace with the chunks of your model's stream
      setTurns((all) => [...all.slice(0, -1), agent(answer, true)]);
    }
    setTurns((all) => [...all.slice(0, -1), agent(answer, false)]);
    setStatus("ready");
  }

  return (
    <Chat
      className="h-dvh"
      turns={turns}
      status={status}
      onSubmit={(message) => send(message.text)}
      agentName="Assistant"
      starters={[{ title: "Summarise my week" }, { title: "Draft a reply" }]}
    />
  );
}
