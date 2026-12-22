/** The stage's settings page: sections, switches, a danger zone. */
import { useId, useState } from "react";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { Separator } from "@/registry/base/ui/separator";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";

const NOTICES = [
  { id: "mentions", title: "Mentions", text: "When someone writes your name.", on: true },
  { id: "digest", title: "Weekly summary", text: "Every Monday at nine.", on: true },
  { id: "news", title: "Product news", text: "About once a month.", on: false },
] as const;

const PEOPLE = [
  { name: "Ada Lindqvist", mail: "ada@northwind.dev", role: "Owner" },
  { name: "Malik Kone", mail: "malik@northwind.dev", role: "Editor" },
  { name: "Jun Sato", mail: "jun@northwind.dev", role: "Viewer" },
] as const;

export function SettingsScene() {
  const id = useId();
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(NOTICES.map((n) => [n.id, n.on])));
  return (
    <div data-enter className="mx-auto w-full max-w-3xl space-y-6 p-4 @3xl:py-10">
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold type-display">Settings</h2>
        <Tabs defaultValue="account">
          <TabsList>
            <TabsTrigger aria-controls={undefined} value="account">
              Account
            </TabsTrigger>
            <TabsTrigger aria-controls={undefined} value="team">
              Team
            </TabsTrigger>
            <TabsTrigger aria-controls={undefined} value="billing">
              Billing
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>What the others see.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar size="xl">
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
            <Button size="sm" variant="outline">
              Change picture
            </Button>
          </div>
          <div className="grid gap-4 @lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-name`}>Name</Label>
              <Input id={`${id}-name`} defaultValue="Ada Lindqvist" autoComplete="off" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-mail`}>Email</Label>
              <Input id={`${id}-mail`} defaultValue="ada@northwind.dev" autoComplete="off" />
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="ghost">Cancel</Button>
          <Button>Save</Button>
        </CardFooter>
      </Card>

      <div className="grid gap-6 @3xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {NOTICES.map((n, i) => (
              <div key={n.id} className="space-y-4">
                {i > 0 && <Separator />}
                <Label className="leading-normal font-normal flex items-center justify-between gap-4 text-sm">
                  <span>
                    <span className="block font-medium">{n.title}</span>
                    <span className="block text-muted-foreground">{n.text}</span>
                  </span>
                  <Switch
                    checked={on[n.id] ?? false}
                    onCheckedChange={(v) => setOn((s) => ({ ...s, [n.id]: v }))}
                    aria-label={n.title}
                  />
                </Label>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {PEOPLE.map((p) => (
              <div key={p.name} className="flex items-center gap-3 text-sm">
                <Avatar>
                  <AvatarFallback>{p.name[0]}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-muted-foreground">{p.mail}</span>
                </span>
                <Badge variant={p.role === "Owner" ? "default" : "secondary"}>{p.role}</Badge>
              </div>
            ))}
            <Button variant="soft" className="mt-1 w-full">
              Invite someone
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <span>
            <span className="block font-medium">Delete the workspace</span>
            <span className="block text-muted-foreground">Everything in it goes, for everyone.</span>
          </span>
          <Button variant="destructive">Delete</Button>
        </CardContent>
      </Card>
    </div>
  );
}
