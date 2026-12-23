"use client";

/**
 * User turn — the user's message in its bubble on the right, with a copy action
 * on hover: what makes a thread scannable at a glance. `data-user-turn` marks it
 * for an outline or a scroll-to.
 * Props: `text`, `copyLabel`, `copiedLabel`, `effect` (the bubble's material; inherits the global effect).
 */
import * as React from "react";
import type { Components } from "streamdown";

import { Message, MessageAction, MessageActions, MessageContent, MessageResponse } from "@/registry/ai/ui/message";
import { Check, Copy } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";

const RESPONSE_COMPONENTS = { strong: "strong", em: "em" } satisfies Components;

export interface UserTurnProps {
  readonly text: string;
  readonly copyLabel?: string | undefined;
  readonly copiedLabel?: string | undefined;
  /** The bubble's material; inherits the global effect. */
  readonly effect?: EffectProp | undefined;
  readonly className?: string | undefined;
}

export function UserTurn({ text, copyLabel = "Copy", copiedLabel = "Copied", effect, className }: UserTurnProps) {
  const [copied, setCopied] = React.useState(false);

  const copy = () => {
    void navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {},
    );
  };

  return (
    <Message from="user" data-user-turn className={cn("group/turn", className)}>
      {text.length > 0 ? (
        <MessageContent effect={effect}>
          <MessageResponse components={RESPONSE_COMPONENTS}>{text}</MessageResponse>
        </MessageContent>
      ) : null}
      {text.length > 0 ? (
        <MessageActions className="-mt-1 -mb-7 h-7 group-[.is-user]:-mr-1 opacity-0 transition-opacity duration-fast focus-within:opacity-100 group-hover/turn:opacity-100 [@media(hover:none)]:opacity-100">
          <MessageAction
            label={copyLabel}
            tooltip={copied ? copiedLabel : copyLabel}
            onClick={copy}
            className="size-7 pointer-coarse:-my-1.5 pointer-coarse:size-10"
          >
            <span key={copied ? "check" : "copy"} className={cn("inline-flex", copied && "animate-pop-in")}>
              {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            </span>
          </MessageAction>
        </MessageActions>
      ) : null}
    </Message>
  );
}
