import "@/registry/editor/ui/rich-text-editor/editor.css";

import { DocumentPage } from "@/registry/blocks/ui/document-page";

export const layout = "padded";

export default function DocumentPageDemo() {
  return <DocumentPage onShare={() => {}} />;
}

export const variants = {
  "Without outline": () => <DocumentPage outline={false} />,
};

export const props = [
  {
    name: "doc",
    type: "DocumentPageDoc",
    description: "{ id, icon?, title, body (HTML), path?, authors?, tags?, updatedAt? }.",
  },
  { name: "users", type: "MentionUser[]", description: "People offered by `@`." },
  {
    name: "onSave",
    type: "(doc) => void | Promise<void>",
    description: "Called 800 ms after the last change to the title or body.",
  },
  { name: "onShare", type: "(doc) => void", description: "The Share button; hidden without it." },
  {
    name: "outline",
    type: "boolean",
    default: "true",
    description: "Live list of headings beside the page, the one being read marked (wide screens).",
  },
];
