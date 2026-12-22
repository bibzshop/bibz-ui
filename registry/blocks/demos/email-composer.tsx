import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EmailComposer } from "@/registry/blocks/ui/email-composer";

export const layout = "padded";

export default function EmailComposerDemo() {
  return <EmailComposer />;
}

export const variants = {
  "Blank message": () => <EmailComposer defaultTo={[]} defaultSubject="" defaultBody="<p></p>" />,
};

export const props = [
  { name: "defaultTo", type: "string[]", description: "Initial recipients." },
  { name: "defaultSubject", type: "string", description: "Initial subject." },
  { name: "defaultBody", type: "string", description: "HTML the message starts with, before the signature." },
  { name: "signature", type: "string", description: "HTML appended to the body." },
  { name: "contacts", type: "string[]", description: "Addresses suggested in To, Cc and Bcc." },
  {
    name: "onSend",
    type: "(email: EmailDraft) => void",
    description: "{ to, cc, bcc, subject, html, text, attachments }.",
  },
  { name: "onDiscard", type: "() => void", description: "Close or discard." },
];
