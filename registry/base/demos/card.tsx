import { DUNES, LAKE, PEOPLE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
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
import { ArrowUpRight, Bookmark, Clock, MoreHorizontal, Sailboat, Sun, Users } from "@/registry/core/lib/icons";

export default function CardDemo() {
  return (
    <Card className="w-full max-w-sm">
      <CardMedia inset src={LAKE} alt="A sailing boat on a lake at first light" ratio={16 / 9} reveal />
      <CardHeader>
        <CardTitle className="text-lg">Lake Orrin at first light</CardTitle>
        <CardDescription>Two hours under sail, coffee on board, back before the ferries leave.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="Save">
            <Bookmark />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Clock className="size-4" /> 5:40, daily
        </span>
        <span className="flex items-center gap-1.5">
          <Users className="size-4" /> 6 seats
        </span>
      </CardContent>
      <CardFooter className="justify-between border-t">
        <p className="text-sm text-muted-foreground">
          <span className="type-display text-xl text-foreground tabular-nums">€64</span> per person
        </p>
        <Button>Book a seat</Button>
      </CardFooter>
    </Card>
  );
}

const GROUNDS = [
  { variant: "default", title: "Default", body: "The style's own card: its line, its sheen, its depth." },
  { variant: "elevated", title: "Elevated", body: "One level up. It casts the shadow of what floats." },
  { variant: "outline", title: "Outline", body: "A line and nothing else. The page shows through." },
  { variant: "sunken", title: "Sunken", body: "A well, for a card inside a card or a quiet aside." },
] as const;

const TRIPS = [
  { src: LAKE, alt: "A lake at first light", icon: Sailboat, title: "On the water", note: "4 departures" },
  { src: STAIRS, alt: "A stair in hard sun", icon: Sun, title: "White villages", note: "9 walks" },
  { src: DUNES, alt: "Dunes at the end of the day", icon: Users, title: "Desert camps", note: "2 places left" },
] as const;

export const variants = {
  Grounds: () => (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      {GROUNDS.map(({ variant, title, body }) => (
        <Card key={variant} variant={variant} padding="sm">
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{body}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  ),
  Interactive: () => (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {TRIPS.map(({ src, alt, title, note }) => (
        <Card key={title} asChild interactive padding="sm">
          <a href="#trip">
            <CardMedia src={src} alt={alt} ratio={4 / 3} reveal />
            <CardHeader>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{note}</CardDescription>
              <CardAction>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
          </a>
        </Card>
      ))}
    </div>
  ),
  "Nested in a card": () => (
    <Card className="w-full max-w-md">
      <CardHeader className="border-b">
        <CardTitle>Crew for Saturday</CardTitle>
        <CardDescription>Both have confirmed. Weather is checked at 20:00.</CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon-sm" aria-label="More">
            <MoreHorizontal />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {[
          { name: "Camille Durand", role: "Skipper", src: PEOPLE.camille },
          { name: "Idris Bah", role: "Deckhand", src: PEOPLE.idris },
        ].map((person) => (
          <Card key={person.name} variant="sunken" padding="sm">
            <CardContent className="flex items-center gap-3">
              <Avatar size="lg">
                <AvatarImage src={person.src} alt="" />
                <AvatarFallback>{person.name[0]}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{person.name}</p>
                <p className="text-xs text-muted-foreground">{person.role}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </CardContent>
      <CardFooter className="justify-between">
        <Badge variant="success" dot>
          Ready to sail
        </Badge>
        <Button variant="outline" size="sm">
          Message the crew
        </Button>
      </CardFooter>
    </Card>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "elevated" | "outline" | "sunken" | "ghost"',
    default: '"default"',
    description: "The ground of the card.",
  },
  {
    name: "padding",
    type: '"none" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "The air around and between its parts.",
  },
  {
    name: "interactive",
    type: "boolean",
    default: "false",
    description: "Lifts under the pointer by the style's lift, with a focus ring. Pair it with `asChild` and a link.",
  },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow" | "shimmer"',
    default: '"none"',
    description: "A material over the card.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Render the child element (a link, an article) as the card.",
  },
  { name: "src, alt", type: "string", description: "CardMedia: an image, drawn in the page's render." },
  {
    name: "inset",
    type: "boolean",
    default: "false",
    description: "CardMedia: set inside the card, its corners nested in the card's.",
  },
];
