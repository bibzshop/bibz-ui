import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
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
import { BadgeCheck, ChevronRight } from "@/registry/core/lib/icons";

export default function ItemDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Item variant="outline">
        <ItemContent>
          <ItemTitle>Invoice INV-2048</ItemTitle>
          <ItemDescription>Due March 28 · $1,240.00 · Acme Studio</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="outline" size="sm">
            Pay now
          </Button>
        </ItemActions>
      </Item>
      <Item variant="muted" size="sm" asChild>
        <a href="#item">
          <ItemMedia>
            <BadgeCheck className="size-5" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Your identity has been verified</ItemTitle>
          </ItemContent>
          <ItemActions>
            <ChevronRight className="size-4" />
          </ItemActions>
        </a>
      </Item>
    </div>
  );
}

export const variants = {
  Group: () => (
    <ItemGroup className="w-full max-w-md rounded-(--card-radius) border">
      {[
        { name: "Ada Lovelace", email: "ada@analytical.dev" },
        { name: "Grace Hopper", email: "grace@cobol.org" },
        { name: "Katherine Johnson", email: "kj@nasa.example" },
      ].map(({ name, email }, i) => (
        <div key={name}>
          {i > 0 && <ItemSeparator />}
          <Item>
            <ItemMedia>
              <Avatar>
                <AvatarFallback>
                  {name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{name}</ItemTitle>
              <ItemDescription>{email}</ItemDescription>
            </ItemContent>
          </Item>
        </div>
      ))}
    </ItemGroup>
  ),
};

export const props = [
  { name: "variant", type: '"default" | "outline" | "muted"', default: '"default"' },
  { name: "size", type: '"default" | "sm"', default: '"default"' },
  { name: "asChild", type: "boolean", default: "false" },
];
