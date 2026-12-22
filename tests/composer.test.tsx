import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PromptDraft } from "@/registry/ai/lib/prompt-mentions";
import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/registry/ai/ui/prompt-input";
import { PromptInputEditor } from "@/registry/ai/ui/prompt-input-editor";
import { PromptInputEditor as BasePromptInputEditor } from "@/registry/ai/ui/prompt-input-editor.base-ui";
import { PromptInputEditor as UiSdkPromptInputEditor } from "@/registry/ai/ui/prompt-input-editor.ui-sdk";
import { Chatbot } from "@/registry/blocks/ui/chatbot";

afterEach(cleanup);

const field = () => screen.getByRole("textbox") as HTMLTextAreaElement;
const send = () => screen.getByRole("button", { name: "Send" }) as HTMLButtonElement;
const settle = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 30))));

/** An app that empties its own `value` as it sends. */
function Controlled({ onSend }: { onSend: () => Promise<void> }) {
  const [draft, setDraft] = React.useState("");
  return (
    <PromptInput
      onSubmit={() => {
        setDraft("");
        return onSend();
      }}
    >
      <PromptInputTextarea value={draft} onChange={(event) => setDraft(event.target.value)} />
      <PromptInputSubmit />
    </PromptInput>
  );
}

const turns: ChatTurn[] = [{ kind: "user", key: "1", text: "Hello" }];

/** The message shows at once, then the server does not answer. */
function OfflineChat() {
  const [shown, setShown] = React.useState<ChatTurn[]>([]);
  return (
    <Chat
      turns={shown}
      onSubmit={async () => {
        setShown(turns);
        throw new Error("offline");
      }}
    />
  );
}

describe("PromptInput", () => {
  it.each([
    ["rejects", () => Promise.reject(new Error("offline"))],
    [
      "throws",
      () => {
        throw new Error("offline");
      },
    ],
  ])("gives a controlled draft back when the send %s at once", async (_, fail) => {
    render(<Controlled onSend={fail} />);
    fireEvent.change(field(), { target: { value: "Ship it" } });
    fireEvent.click(send());
    await settle();
    expect(field().value).toBe("Ship it");
    expect(send().disabled).toBe(false);
  });

  it("does not put a failed draft over new words", async () => {
    let fail = () => {};
    const { container } = render(
      <PromptInput onSubmit={() => new Promise<void>((_, reject) => (fail = () => reject(new Error("late"))))}>
        <PromptInputTextarea />
        <PromptInputSubmit />
      </PromptInput>,
    );
    fireEvent.input(field(), { target: { value: "First" } });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await settle();
    expect(field().value).toBe("");
    fireEvent.input(field(), { target: { value: "Second" } });
    fail();
    await settle();
    expect(field().value).toBe("Second");
  });

  it.each([
    ["Radix", PromptInputEditor],
    ["Base UI", BasePromptInputEditor as typeof PromptInputEditor],
    ["UI SDK", UiSdkPromptInputEditor as typeof PromptInputEditor],
  ])("gives the editor's draft back with its chips (%s)", async (_, Editor) => {
    const draft: PromptDraft = { text: "Ask ￼ now", mentions: [{ id: "ada", label: "Ada", kind: "user" }] };
    const sent: PromptInputMessage[] = [];
    const { container } = render(
      <PromptInput
        onSubmit={(message) => {
          sent.push(message);
          return Promise.reject(new Error("offline"));
        }}
      >
        <Editor defaultValue={draft} />
        <PromptInputSubmit />
      </PromptInput>,
    );
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await settle();
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await settle();
    expect(sent.map((message) => message.text)).toEqual(["Ask @Ada now", "Ask @Ada now"]);
    expect(container.querySelectorAll("[data-slot=prompt-input-mention]")).toHaveLength(1);
  });

  it("stops through onClick when there is no onStop", () => {
    const click = vi.fn();
    render(
      <PromptInput status="streaming" onSubmit={() => {}}>
        <PromptInputTextarea />
        <PromptInputSubmit onClick={click} />
      </PromptInput>,
    );
    const stop = screen.getByRole("button", { name: "Stop" }) as HTMLButtonElement;
    expect(stop.disabled).toBe(false);
    fireEvent.click(stop);
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("follows the app's own textarea", async () => {
    const sent: string[] = [];
    render(
      <PromptInput onSubmit={({ text }) => void sent.push(text)}>
        <textarea name="message" />
        <PromptInputSubmit />
      </PromptInput>,
    );
    expect(send().disabled).toBe(true);
    fireEvent.input(field(), { target: { value: "Mine" } });
    expect(send().disabled).toBe(false);
    fireEvent.click(send());
    await settle();
    expect(sent).toEqual(["Mine"]);
    expect(send().disabled).toBe(true);
  });

  it("keeps the text of a send refused while an answer streams", async () => {
    const submit = vi.fn();
    const { container } = render(
      <PromptInput status="streaming" onSubmit={submit}>
        <PromptInputTextarea />
      </PromptInput>,
    );
    fireEvent.input(field(), { target: { value: "Wait for me" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    await settle();
    expect(submit).not.toHaveBeenCalled();
    expect(field().value).toBe("Wait for me");
  });
});

describe("Chat", () => {
  it("keeps the draft when the thread fills or empties", () => {
    const { rerender } = render(<Chat turns={[]} onSubmit={() => {}} />);
    const before = field();
    fireEvent.change(before, { target: { value: "Half a thought" } });
    rerender(<Chat turns={turns} onSubmit={() => {}} />);
    expect(field()).toBe(before);
    expect(field().value).toBe("Half a thought");
    rerender(<Chat turns={[]} onSubmit={() => {}} />);
    expect(field().value).toBe("Half a thought");
  });

  it("gives the first message back when its send fails", async () => {
    render(<OfflineChat />);
    fireEvent.change(field(), { target: { value: "Hello" } });
    fireEvent.click(send());
    await settle();
    expect(field().value).toBe("Hello");
  });
});

describe("Chatbot", () => {
  /** An answer that never ends on its own. */
  function endless() {
    const signals: AbortSignal[] = [];
    return {
      signals,
      respond: (_: string, { signal }: { signal: AbortSignal }) => {
        signals.push(signal);
        return new Promise<string>(() => {});
      },
    };
  }

  it("answers with no past conversation", async () => {
    render(<Chatbot initialSessions={[]} respond={async () => "All good."} />);
    fireEvent.click(screen.getByRole("button", { name: /Explain a failed build/ }));
    await waitFor(() => expect(screen.getByText("All good.")).toBeTruthy());
  });

  it("keeps answering when its own row is clicked, stops when it is deleted", async () => {
    const { signals, respond } = endless();
    render(<Chatbot respond={respond} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Message" }), { target: { value: "Go on" } });
    fireEvent.click(send());
    await waitFor(() => expect(signals).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "Catalog slow after a release" }));
    expect(signals[0]?.aborted).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Delete Catalog slow after a release" }));
    expect(signals[0]?.aborted).toBe(true);
    expect(send()).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Invoice list index");
  });
});
