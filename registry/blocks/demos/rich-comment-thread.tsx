import "@/registry/editor/ui/rich-text-editor/editor.css";

import { RichCommentThread } from "@/registry/blocks/ui/rich-comment-thread";

export const layout = "padded";

export default function RichCommentThreadDemo() {
  return <RichCommentThread />;
}

export const variants = {
  "No comment yet": () => <RichCommentThread comments={[]} />,
};

export const props = [
  {
    name: "comments",
    type: "RichComment[]",
    description: "Initial comments: { id, author, body (HTML), createdAt (ISO date), reactions?, replies? }.",
  },
  { name: "currentUser", type: "MentionUser", description: "Author of new comments and reactions." },
  { name: "users", type: "MentionUser[]", description: "People offered by `@` in the composers." },
  { name: "title", type: "ReactNode", default: '"Discussion"', description: "Heading of the thread." },
  { name: "locale", type: "string", default: '"en-US"', description: "Language of the dates." },
  { name: "onCommentsChange", type: "(comments) => void", description: "Every change: new comment, reply, reaction." },
];
