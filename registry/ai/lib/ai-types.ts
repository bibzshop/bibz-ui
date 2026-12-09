/**
 * The shapes the AI components share, structural so no AI SDK is required:
 * they mirror the Vercel AI SDK's UI types, so its messages fit as they are,
 * and any other runtime can build them by hand.
 */

export type ChatStatus = "ready" | "submitted" | "streaming" | "error";

export type ToolState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error"
  | "approval-requested"
  | "approval-responded"
  | "output-denied";

export type MessageRole = "user" | "assistant" | "system";

export interface ToolPartLike {
  readonly type: string;
  readonly state: ToolState;
  readonly input?: unknown;
  readonly output?: unknown;
  readonly errorText?: string;
}

export interface FileUIPart {
  readonly type: "file";
  readonly mediaType?: string;
  readonly filename?: string;
  readonly url: string;
}

export interface SourceDocumentUIPart {
  readonly type: "source-document";
  readonly sourceId: string;
  readonly mediaType: string;
  readonly title: string;
  readonly filename?: string;
}

export interface MessagePartLike {
  readonly type: string;
  readonly text?: string;
}

export interface MessageLike {
  readonly role: MessageRole;
  readonly parts: readonly MessagePartLike[];
}
