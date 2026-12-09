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
          <ItemTitle>Basic item</ItemTitle>
          <ItemDescription>A simple item with a title and a description.</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="outline" size="sm">
            Action
          </Button>
        </ItemActions>
      </Item>
      <Item variant="muted" size="sm" asChild>
        <a href="#item">
          <ItemMedia>
            <BadgeCheck className="size-5" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>Your profile has been verified.</ItemTitle>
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
      {["Ada", "Grace"].map((name, i) => (
        <div key={name}>
          {i > 0 && <ItemSeparator />}
          <Item>
            <ItemMedia>
              <Avatar>
                <AvatarFallback>{name.slice(0, 2)}</AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{name}</ItemTitle>
              <ItemDescription>{name.toLowerCase()}@example.com</ItemDescription>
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
