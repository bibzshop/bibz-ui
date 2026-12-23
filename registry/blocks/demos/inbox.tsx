import * as React from "react";
import { INBOX_FOLDERS, Inbox, type InboxMessage, type InboxPerson } from "@/registry/blocks/ui/inbox";

export const layout = "fullscreen";

const NOW = new Date();
const at = (daysAgo: number, hour: number, minute: number) =>
  new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() - daysAgo, hour, minute);

const ME: InboxPerson = { name: "Camille Durand", email: "camille@halden.io" };
const INES: InboxPerson = { name: "Inès Moreau", email: "ines@halden.io" };
const HUGO: InboxPerson = { name: "Hugo Bernard", email: "hugo@halden.io" };
const TOMASZ: InboxPerson = { name: "Tomasz Nowak", email: "tomasz@northwind.dev" };

/** A message of one mail. */
const one = (
  id: string,
  from: InboxPerson,
  subject: string,
  preview: string,
  date: Date,
  more: Partial<InboxMessage> = {},
): InboxMessage => ({
  id,
  folder: "inbox",
  from,
  subject,
  preview,
  date,
  thread: [{ id: `${id}-1`, from, date, body: <p>{preview}</p> }],
  ...more,
});

const MESSAGES: InboxMessage[] = [
  one(
    "pricing",
    INES,
    "Pricing page, last read",
    "The yearly toggle is on by default now. Two lines I am not sure about.",
    at(0, 9, 41),
    {
      labels: ["Launch"],
      starred: true,
      thread: [
        {
          id: "p1",
          from: ME,
          date: at(1, 17, 5),
          preview: "Can you give it a last read before Thursday?",
          body: <p>Can you give it a last read before Thursday? I would rather cut a line than add one.</p>,
        },
        {
          id: "p2",
          from: HUGO,
          date: at(1, 18, 22),
          preview: "Numbers are right, I checked them against billing.",
          body: <p>Numbers are right, I checked them against billing. The seat price rounds correctly in euros too.</p>,
        },
        {
          id: "p3",
          from: INES,
          date: at(0, 9, 41),
          body: (
            <>
              <p>
                I read it twice. The yearly toggle is on by default now, and the page is calmer for it. Two lines I am
                not sure about:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>“For companies with many teams” says nothing about what they get.</li>
                <li>The refund answer promises 30 days. Support told me 14.</li>
              </ul>
              <p>If you agree on both, I can change them this morning and we ship at noon.</p>
            </>
          ),
          attachments: [
            { name: "pricing-v3.pdf", size: "1.2 MB", href: "#pricing" },
            { name: "refund-policy.md", size: "4 KB", href: "#refund" },
          ],
        },
      ],
    },
  ),
  one(
    "trial",
    TOMASZ,
    "Extending our trial",
    "We are 40 people now and the trial ends on Friday. Could we get another week?",
    at(0, 8, 17),
    {
      unread: true,
      labels: ["Sales"],
    },
  ),
  one(
    "standup",
    HUGO,
    "Invite step is in staging",
    "Try it with a new account. The empty state still needs a sentence.",
    at(0, 7, 58),
    {
      unread: true,
    },
  ),
  one(
    "offsite",
    { name: "Nadia Khelifi", email: "nadia@halden.io" },
    "Offsite: the train or the van?",
    "The train is 20 minutes longer, and nobody has to drive back.",
    at(1, 16, 30),
  ),
  one(
    "invoice",
    { name: "Vercel", email: "billing@vercel.com" },
    "Your invoice for December",
    "Your receipt is attached. The total is $240.00.",
    at(1, 6, 2),
  ),
  one(
    "interview",
    { name: "Elena Rossi", email: "elena@umbra.studio" },
    "Thank you for yesterday",
    "I kept thinking about your question on notes that expire. Here is a longer answer.",
    at(3, 11, 12),
    { starred: true },
  ),
  one(
    "security",
    { name: "Marcus Lee", email: "marcus@globex.com" },
    "Security questionnaire",
    "Twelve questions, most of them are yes or no. We need it for procurement.",
    at(4, 14, 45),
    { labels: ["Sales"] },
  ),
  one(
    "draft",
    INES,
    "Decision log, first draft",
    "It is rough on purpose. Tell me what is missing, not what is ugly.",
    at(9, 10, 20),
  ),
  one("sent-1", ME, "Re: Extending our trial", "Of course. You have until the 28th.", at(2, 9, 5), { folder: "sent" }),
];

function LiveInbox() {
  const [messages, setMessages] = React.useState(MESSAGES);
  const before = React.useRef(messages);
  const patch = (id: string, change: Partial<InboxMessage>) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...change } : m)));
  const unread = messages.filter((m) => m.folder === "inbox" && m.unread).length;
  return (
    <Inbox
      messages={messages}
      folders={INBOX_FOLDERS.map((f) => (f.id === "inbox" ? { ...f, count: unread } : f))}
      defaultValue="pricing"
      locale="en-US"
      onCompose={() => {}}
      onRead={(id, read) => patch(id, { unread: !read })}
      onStar={(id, starred) => patch(id, { starred })}
      onArchive={(id) => {
        before.current = messages;
        patch(id, { folder: "archive" });
      }}
      onDelete={(id) => {
        before.current = messages;
        setMessages((all) => all.filter((m) => m.id !== id));
      }}
      onUndo={() => setMessages(before.current)}
      onReply={(id, text) =>
        setMessages((all) =>
          all.map((m) =>
            m.id === id
              ? {
                  ...m,
                  thread: [
                    ...m.thread,
                    {
                      id: `${id}-${m.thread.length + 1}`,
                      from: ME,
                      date: new Date(),
                      body: <p>{text}</p>,
                      preview: text,
                    },
                  ],
                }
              : m,
          ),
        )
      }
    />
  );
}

export default function InboxDemo() {
  return <LiveInbox />;
}

const frame = "h-[30rem] w-full overflow-hidden rounded-(--card-radius) border border-line";

export const variants = {
  Loading: () => (
    <div className={frame}>
      <Inbox messages={[]} loading />
    </div>
  ),
  Empty: () => (
    <div className={frame}>
      <Inbox messages={[]} onCompose={() => {}} />
    </div>
  ),
  Error: () => (
    <div className={frame}>
      <Inbox messages={[]} error="The server took too long to answer." onRetry={() => {}} />
    </div>
  ),
};

export const props = [
  {
    name: "messages",
    type: "InboxMessage[]",
    description:
      "Newest first: from, subject, preview, date, `unread`, `starred`, `labels`, `folder`, and its `thread`.",
  },
  {
    name: "folders",
    type: "{ id, label, icon?, count? }[]",
    default: "INBOX_FOLDERS",
    description: "`starred` gathers the starred ones of every folder.",
  },
  { name: "folder / defaultFolder / onFolderChange", type: "string", default: "the first" },
  {
    name: "value / defaultValue / onValueChange",
    type: "string",
    description: "The open message. On a phone the list shows first anyway.",
  },
  {
    name: "onArchive / onDelete / onStar / onRead / onReply / onCompose",
    type: "function",
    description: "Each action shows only when it has its callback.",
  },
  { name: "onUndo", type: "() => void", description: "Offered for six seconds after an archive or a delete (Z)." },
  {
    name: "loading / error / onRetry",
    type: "boolean / ReactNode / () => void",
    description: "The states of the list.",
  },
  {
    name: "locale / now",
    type: "string / Date",
    default: "the browser's",
    description: "How dates read, and what today is.",
  },
];
