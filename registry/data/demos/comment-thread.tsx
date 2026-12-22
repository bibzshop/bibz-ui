import * as React from "react";
import {
  type CommentAuthor,
  CommentComposer,
  type CommentData,
  CommentThread,
} from "@/registry/data/ui/comment-thread";

export const layout = "padded";

const NOW = new Date("2026-12-08T15:30:00Z");
const ME: CommentAuthor = { id: "u-ana", name: "Ana Ruiz" };
const MEI: CommentAuthor = { id: "u-mei", name: "Mei Lin" };
const TOM: CommentAuthor = { id: "u-tom", name: "Tom Becker" };

const THREAD: CommentData[] = [
  {
    id: "c1",
    author: MEI,
    createdAt: "2026-12-08T09:12:00Z",
    body: "The totals on the review step don't include the shipping fee yet.\nCan we show it as its own line before Friday's demo?",
    reactions: [
      { emoji: "👀", count: 2 },
      { emoji: "👍", count: 1, reacted: true },
    ],
    replies: [
      {
        id: "c2",
        author: ME,
        createdAt: "2026-12-08T10:03:00Z",
        body: "Yes — I'll add a “Shipping” row under the subtotal and move the VAT line below it.",
        edited: true,
      },
      {
        id: "c3",
        author: TOM,
        createdAt: "2026-12-08T14:47:00Z",
        body: "Free shipping over €50 should show €0.00 rather than hiding the row.",
        reactions: [{ emoji: "🎉", count: 1 }],
      },
    ],
  },
  {
    id: "c4",
    author: TOM,
    createdAt: "2026-12-07T16:20:00Z",
    body: "Screenshots of the new empty state are in the design file, page 4.",
  },
];

let next = 10;
const uid = () => `c${next++}`;

/** Toggle the current user's reaction (the demo's bookkeeping; your API does this). */
function toggle(reactions: CommentData["reactions"] = [], emoji: string) {
  const found = reactions.find((r) => r.emoji === emoji);
  if (!found) return [...reactions, { emoji, count: 1, reacted: true }];
  return reactions
    .map((r) => (r.emoji === emoji ? { ...r, count: r.count + (r.reacted ? -1 : 1), reacted: !r.reacted } : r))
    .filter((r) => r.count > 0);
}

function mapDeep(list: CommentData[], id: string, f: (c: CommentData) => CommentData | null): CommentData[] {
  return list.flatMap((c) => {
    if (c.id === id) {
      const out = f(c);
      return out ? [out] : [];
    }
    return [{ ...c, ...(c.replies ? { replies: mapDeep(c.replies, id, f) } : {}) }];
  });
}

function useThread(initial: CommentData[]) {
  const [comments, setComments] = React.useState(initial);
  const at = () => new Date(NOW).toISOString();
  return {
    comments,
    onAdd: (body: string) => setComments((all) => [...all, { id: uid(), author: ME, createdAt: at(), body }]),
    onReply: (parentId: string, body: string) =>
      setComments((all) =>
        mapDeep(all, parentId, (c) => ({
          ...c,
          replies: [...(c.replies ?? []), { id: uid(), author: ME, createdAt: at(), body }],
        })),
      ),
    onEdit: (id: string, body: string) => setComments((all) => mapDeep(all, id, (c) => ({ ...c, body, edited: true }))),
    onDelete: (id: string) => setComments((all) => mapDeep(all, id, () => null)),
    onReact: (id: string, emoji: string) =>
      setComments((all) => mapDeep(all, id, (c) => ({ ...c, reactions: toggle(c.reactions, emoji) }))),
  };
}

export default function CommentThreadDemo() {
  const thread = useThread(THREAD);
  return <CommentThread {...thread} currentUser={ME} now={NOW} className="mx-auto w-full max-w-2xl" />;
}

function ReadOnly() {
  return <CommentThread comments={THREAD} now={NOW} className="mx-auto w-full max-w-2xl" />;
}

function Empty() {
  const thread = useThread([]);
  return <CommentThread {...thread} currentUser={ME} now={NOW} className="mx-auto w-full max-w-2xl" />;
}

export const variants = {
  "Read only": () => <ReadOnly />,
  Empty: () => <Empty />,
  "Composer alone": () => <CommentComposer onSubmit={() => {}} className="mx-auto w-full max-w-xl" />,
};

export const props = [
  {
    name: "comments",
    type: "CommentData[]",
    description: "{ id, author, createdAt, body, edited?, reactions?, replies?, canEdit?, canDelete? }.",
  },
  { name: "currentUser", type: "{ id?, name, src? }", description: "Their own comments get the edit / delete menu." },
  { name: "onAdd", type: "(body) => void", description: "Shows the composer under the thread." },
  { name: "onReply", type: "(parentId, body) => void", description: "Shows Reply; replies are one level deep." },
  { name: "onEdit / onDelete", type: "(id, body?) => void" },
  { name: "onReact", type: "(id, emoji) => void", description: "Shows the reactions; the app toggles them." },
  { name: "reactionChoices", type: "string[]", default: "👍 🎉 ❤️ 👀 🚀 😄" },
  { name: "renderBody", type: "(body: string) => ReactNode", description: "Plain text by default; e.g. markdown." },
  { name: "now", type: "Date", description: "Reference time for “3 h ago”." },
  { name: "labels", type: "Partial<CommentLabels>", description: "Every string, English by default." },
];
