import { Button } from "@/registry/base/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardMedia,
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
          <Button variant="link" className="px-0">
            Sign up
          </Button>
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
  { effect: "glass", title: "Glass", body: "Frosted translucent surface with a 1px top specular rim." },
  { effect: "afterglow", title: "Afterglow", body: "Clean at rest; illuminates a hairline accent edge on hover." },
  { effect: "shimmer", title: "Shimmer", body: "Whisper-subtle diagonal specular glint sweeping on hover." },
] as const;

export const variants = {
  "With media": () => (
    <Card className="w-full max-w-sm">
      <CardMedia>
        <div className="aspect-[16/9] bg-[radial-gradient(120%_120%_at_20%_10%,var(--color-primary),transparent_60%),linear-gradient(135deg,var(--color-muted),var(--color-accent))]" />
      </CardMedia>
      <CardHeader>
        <CardTitle>Lisbon in October</CardTitle>
        <CardDescription>Seven days, three neighbourhoods, one very good pastel de nata.</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm">
            Save
          </Button>
        </CardAction>
      </CardHeader>
      <CardFooter className="justify-between text-sm text-muted-foreground">
        <span>7 days</span>
        <span className="tabular-nums">from $1,240</span>
      </CardFooter>
    </Card>
  ),
  Effects: () => (
    <div className="w-full max-w-3xl rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
      <div className="grid gap-4 sm:grid-cols-3">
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
    type: '"none" | "glass" | "afterglow" | "shimmer"',
    default: '"none"',
    description: "Optional glass translucency, hover hairline afterglow, or hover specular shimmer.",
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
