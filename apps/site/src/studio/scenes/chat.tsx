/** The stage's chat: a list of threads, a conversation with a card in it, and a composer that answers. */
import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/base/ui/input-group";
import { ArrowUp, Check, Paperclip, Plus, Sparkles } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

const THREADS = [
  { title: "Trip to Lisbon", when: "Now", on: true },
  { title: "Launch email, second draft", when: "2 h" },
  { title: "Why is the build slow?", when: "Mon" },
  { title: "Gift ideas for Jun", when: "Sun" },
] as const;

const PLAN = ["Alfama on foot, lunch by the river", "Tram 28 before nine", "Day trip to Sintra"] as const;
const REPLIES = [
  "Done. I moved Sintra to Saturday: it should be quieter, and the weather looks better.",
  "Good idea. I kept two free hours in the afternoon, so nothing feels rushed.",
  "Added. You are still $140 under your budget.",
] as const;

interface Line {
  readonly me: boolean;
  readonly text: string;
}

function Bubble({ me, children }: { me: boolean; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "animate-enter max-w-[85%] text-[15px] leading-relaxed",
        me ? "ml-auto w-fit rounded-(--card-radius) bg-primary px-4 py-2.5 text-primary-foreground" : "mr-auto",
      )}
    >
      {children}
    </div>
  );
}

export function ChatScene() {
  const [lines, setLines] = useState<readonly Line[]>([]);
  const [text, setText] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const send = () => {
    const said = text.trim();
    if (!said) return;
    setText("");
    setLines((l) => [...l, { me: true, text: said }]);
    timer.current = window.setTimeout(
      () => setLines((l) => [...l, { me: false, text: REPLIES[l.length % REPLIES.length] ?? REPLIES[0] }]),
      700,
    );
  };
  return (
    <div className="flex h-full min-h-[34rem]">
      <div className="hidden w-60 shrink-0 flex-col gap-0.5 border-r border-line bg-surface-base p-3 surface-base @3xl:flex">
        <Button variant="outline" size="sm" className="mb-3">
          <Plus /> New chat
        </Button>
        {THREADS.map((t) => (
          <div
            key={t.title}
            className={cn(
              "flex h-9 items-center gap-2 rounded-(--nav-radius) px-2.5 text-sm text-muted-foreground",
              "on" in t && "bg-selected font-medium text-selected-foreground",
            )}
          >
            <span className="min-w-0 flex-1 truncate">{t.title}</span>
            <span className="text-xs font-normal">{t.when}</span>
          </div>
        ))}
      </div>
      <div className="mx-auto flex min-w-0 max-w-3xl flex-1 flex-col">
        <div data-enter className="flex-1 space-y-5 px-4 py-6 @3xl:px-8">
          <Bubble me>Three days in Lisbon in April, two people, no rush. What would you do?</Bubble>
          <Bubble me={false}>
            <div className="flex gap-3">
              <Avatar size="sm" className="mt-0.5">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  <Sparkles className="size-3.5" />
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-4">
                <p>
                  Stay in <strong className="font-semibold">Graça</strong>: high up, calm at night, ten minutes from
                  everything. Here is a first plan.
                </p>
                <Card padding="sm" className="max-w-md text-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      Lisbon, 3 days <Badge variant="soft">Draft</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {PLAN.map((p) => (
                        <li key={p} className="flex items-center gap-2.5">
                          <Check className="size-4 shrink-0 text-success" /> {p}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="gap-2">
                    <Button size="sm">Book it</Button>
                    <Button size="sm" variant="ghost">
                      Change
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </div>
          </Bubble>
          {lines.map((l, i) => (
            <Bubble key={i} me={l.me}>
              {l.text}
            </Bubble>
          ))}
        </div>
        <form
          className="sticky bottom-0 px-4 pb-4 @3xl:px-8 @3xl:pb-6"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <InputGroup className="h-12 bg-surface-raised shadow-(--card-shadow)">
            <InputGroupAddon>
              <InputGroupButton size="icon-sm" aria-label="Attach a file">
                <Paperclip />
              </InputGroupButton>
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Message"
              placeholder="Ask for a change…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit" size="icon-sm" variant="default" aria-label="Send">
                <ArrowUp />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </div>
    </div>
  );
}
