import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/registry/base/ui/hover-card";

export default function HoverCardDemo() {
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <Button variant="link">@bibzshop</Button>
      </HoverCardTrigger>
      <HoverCardContent className="w-80">
        <div className="flex gap-4">
          <Avatar>
            <AvatarFallback>BZ</AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h4 className="text-sm font-semibold">@bibzshop</h4>
            <p className="text-sm">Components, themes and effects for every app of the shop.</p>
            <p className="text-xs text-muted-foreground">Joined December 2026</p>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
