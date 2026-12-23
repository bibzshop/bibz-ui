import { DUNES, LAKE, PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/registry/base/ui/item";
import { Picture } from "@/registry/base/ui/picture";
import { ChevronRight, CreditCard, ShieldCheck } from "@/registry/core/lib/icons";

export default function ItemDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Item variant="outline">
        <ItemMedia variant="icon">
          <CreditCard />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Invoice INV-2048</ItemTitle>
          <ItemDescription>€1,240.00, due on March 28</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button size="sm">Pay now</Button>
        </ItemActions>
      </Item>
      <Item variant="muted" asChild>
        <a href="#item">
          <ItemMedia variant="icon">
            <ShieldCheck />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Two-step sign-in is on</ItemTitle>
            <ItemDescription>Codes are sent to your phone ending in 42.</ItemDescription>
          </ItemContent>
          <ItemActions>
            <ChevronRight className="size-4 text-muted-foreground" />
          </ItemActions>
        </a>
      </Item>
    </div>
  );
}

const CREW = [
  { name: "Camille Durand", note: "camille@halden.io", src: PEOPLE.camille, role: "Owner" },
  { name: "Idris Bah", note: "idris@halden.io", src: PEOPLE.idris, role: "Editor" },
  { name: "Yuna Park", note: "Invited two days ago", src: PEOPLE.yuna, role: "Pending" },
];

export const variants = {
  Group: () => (
    <ItemGroup className="w-full max-w-md rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card">
      {CREW.map(({ name, note, src, role }, i) => (
        <div key={name}>
          {i > 0 && <ItemSeparator />}
          <Item size="sm" asChild>
            <a href="#person">
              <ItemMedia>
                <Avatar size="lg">
                  <AvatarImage src={src} alt="" />
                  <AvatarFallback>{name[0]}</AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>{note}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Badge variant={role === "Pending" ? "warning" : "secondary"}>{role}</Badge>
              </ItemActions>
            </a>
          </Item>
        </div>
      ))}
    </ItemGroup>
  ),
  "With a picture": () => (
    <ItemGroup className="w-full max-w-md gap-1">
      {[
        { src: LAKE, title: "Lake Orrin at first light", note: "RAW, 42 MB, edited 12 minutes ago" },
        { src: DUNES, title: "Erg Chebbi, day three", note: "RAW, 38 MB, edited yesterday" },
      ].map(({ src, title, note }) => (
        <Item key={title} size="sm" asChild>
          <button type="button">
            <ItemMedia>
              <Picture src={src} alt="" ratio={4 / 3} radius="sm" className="w-16" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
              <ItemDescription>{note}</ItemDescription>
            </ItemContent>
          </button>
        </Item>
      ))}
    </ItemGroup>
  ),
};

export const props = [
  { name: "variant", type: '"default" | "outline" | "muted"', default: '"default"' },
  { name: "size", type: '"default" | "sm"', default: '"default"' },
  { name: "asChild", type: "boolean", default: "false" },
];
