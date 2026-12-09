import { Button } from "@/registry/base/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/base/ui/card";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { ArrowRight, Shield, Sparkles, Zap } from "@/registry/core/lib/icons";

export default function CardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Login to your account</CardTitle>
        <CardDescription>Enter your email below to login.</CardDescription>
        <CardAction>
          <Button variant="link">Sign up</Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2">
          <Label htmlFor="card-email">Email</Label>
          <Input id="card-email" type="email" placeholder="m@example.com" />
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full">Login</Button>
      </CardFooter>
    </Card>
  );
}

const EFFECT_CARDS = [
  { effect: "glass", title: "Glass", body: "Frosted translucent surface with a specular top rim." },
  { effect: "dither", title: "Dither", body: "Tactile Bayer halftone grain layered over the panel." },
  { effect: "afterglow", title: "Afterglow", body: "Illuminated accent border and ambient hover aura." },
  { effect: "grainient", title: "Grainient", body: "Slowly drifting multi-stop theme gradient mesh." },
  { effect: "dot", title: "Dot", body: "Precision micro-dot matrix texture across the card." },
] as const;

export const variants = {
  Effects: () => (
    <div className="relative w-full max-w-3xl overflow-hidden rounded-(--card-radius) border border-line bg-linear-to-br from-primary/15 via-chart-2/12 to-chart-3/16 p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 right-12 size-44 rounded-full bg-primary/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 left-10 size-44 rounded-full bg-chart-2/25 blur-3xl"
      />
      <div className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EFFECT_CARDS.map((item) => (
          <Card key={item.effect} effect={item.effect} interactive className="gap-3 py-4">
            <CardHeader className="px-4">
              <CardTitle className="text-base">{item.title}</CardTitle>
              <CardDescription className="text-xs">{item.body}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  ),
  Interactive: () => (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      <Card interactive className="gap-3 py-5">
        <CardHeader className="px-5">
          <Sparkles className="size-4 text-primary" />
          <CardTitle className="text-base">Automations</CardTitle>
          <CardDescription className="text-xs">Trigger workflows on every push.</CardDescription>
        </CardHeader>
        <CardFooter className="px-5 text-xs font-medium text-primary">
          Configure <ArrowRight className="ml-1 size-3.5" />
        </CardFooter>
      </Card>
      <Card interactive className="gap-3 py-5">
        <CardHeader className="px-5">
          <Shield className="size-4 text-primary" />
          <CardTitle className="text-base">Permissions</CardTitle>
          <CardDescription className="text-xs">Role-scoped access for every team.</CardDescription>
        </CardHeader>
        <CardFooter className="px-5 text-xs font-medium text-primary">
          Manage <ArrowRight className="ml-1 size-3.5" />
        </CardFooter>
      </Card>
      <Card interactive className="gap-3 py-5">
        <CardHeader className="px-5">
          <Zap className="size-4 text-primary" />
          <CardTitle className="text-base">Edge deploys</CardTitle>
          <CardDescription className="text-xs">Zero-downtime global rollouts.</CardDescription>
        </CardHeader>
        <CardFooter className="px-5 text-xs font-medium text-primary">
          Inspect <ArrowRight className="ml-1 size-3.5" />
        </CardFooter>
      </Card>
    </div>
  ),
};

export const props = [
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface and lighting effect modifier.",
  },
  {
    name: "interactive",
    type: "boolean",
    default: "false",
    description: "Adds hover lift, border contrast, and focus-visible ring.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render the child element (such as a link or article) as the card surface.",
  },
];
