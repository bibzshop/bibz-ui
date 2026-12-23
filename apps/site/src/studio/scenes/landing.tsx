/** The stage's landing page: where a theme shows its faces and its ground. */
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { ArrowRight, Check, Clock, Map as MapIcon, Users } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

const FEATURES = [
  { icon: MapIcon, title: "One map", text: "Every stop, ticket and address on the same page." },
  { icon: Clock, title: "Real times", text: "Trains and opening hours, checked while you plan." },
  { icon: Users, title: "Together", text: "Your friends vote, move things, and see it live." },
] as const;

const PLANS = [
  { name: "Solo", price: "$0", note: "for good", lines: ["Three trips", "Offline maps"], main: false },
  {
    name: "Crew",
    price: "$6",
    note: "a month",
    lines: ["Unlimited trips", "Up to ten people", "Shared budget"],
    main: true,
  },
] as const;

export function LandingScene() {
  return (
    <div data-enter className="mx-auto w-full max-w-5xl px-5 pb-16 @3xl:px-10">
      <div className="flex h-16 items-center gap-6 text-sm">
        <span className="text-lg font-semibold type-display">Wayfare</span>
        <span className="ml-auto hidden text-muted-foreground @xl:inline">Product</span>
        <span className="hidden text-muted-foreground @xl:inline">Prices</span>
        <Button size="sm" variant="outline" className="max-@xl:ml-auto">
          Sign in
        </Button>
      </div>

      <div className="flex flex-col items-center gap-6 py-14 text-center @3xl:py-20">
        <Badge variant="soft">New: night trains</Badge>
        <h2 className="max-w-[14ch] text-[clamp(2.5rem,9cqw,5rem)] leading-[1.02] font-semibold tracking-tight text-balance type-display">
          Trips that plan themselves
        </h2>
        <p className="max-w-[46ch] text-lg text-pretty text-muted-foreground">
          Say where and when. Wayfare finds the trains, the beds and the good tables, then keeps it all in one place.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg">
            Plan a trip <ArrowRight />
          </Button>
          <Button size="lg" variant="outline">
            See an example
          </Button>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <AvatarGroup>
            {["AL", "MK", "JS"].map((who) => (
              <Avatar key={who}>
                <AvatarFallback>{who}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
          12,400 trips this summer
        </div>
      </div>

      <div className="grid gap-4 @2xl:grid-cols-3">
        {FEATURES.map((f) => (
          <Card key={f.title} interactive>
            <CardHeader>
              <span className="mb-2 grid size-10 place-items-center rounded-(--button-radius) bg-primary/12 text-primary">
                <f.icon className="size-5" />
              </span>
              <CardTitle>{f.title}</CardTitle>
              <CardDescription>{f.text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="mx-auto mt-16 grid max-w-2xl gap-4 @xl:grid-cols-2">
        {PLANS.map((p) => (
          <Card key={p.name} className={cn(p.main && "border-primary")}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {p.name} {p.main && <Badge>Popular</Badge>}
              </CardTitle>
              <CardDescription>
                <span className="text-4xl font-semibold text-foreground type-display">{p.price}</span> {p.note}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="space-y-2 text-sm">
                {p.lines.map((l) => (
                  <li key={l} className="flex items-center gap-2">
                    <Check className="size-4 text-primary" /> {l}
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button className="w-full" variant={p.main ? "default" : "outline"}>
                Choose {p.name}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
