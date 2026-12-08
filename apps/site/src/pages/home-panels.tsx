/** The real components the home page prints, restyles and takes apart. */
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/registry/base/ui/avatar";
import { Badge } from "@/registry/base/ui/badge";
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
import { Checkbox } from "@/registry/base/ui/checkbox";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { Progress } from "@/registry/base/ui/progress";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";

export function ReleaseCard() {
  const [rollout, setRollout] = useState([40]);
  return (
    <Card className="gap-5 py-5">
      <CardHeader>
        <CardTitle>Release 2.4</CardTitle>
        <CardDescription>Ships to three regions on merge.</CardDescription>
        <CardAction>
          <Badge>Ready</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="home-notify">Notify the team</Label>
          <Switch id="home-notify" defaultChecked />
        </div>
        <div className="grid gap-2.5">
          <div className="flex justify-between text-sm">
            <span>Rollout</span>
            <span className="font-mono text-muted-foreground tabular-nums">{rollout[0]}%</span>
          </div>
          <Slider value={rollout} onValueChange={setRollout} max={100} step={5} aria-label="Rollout" />
        </div>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline" size="sm">
          Hold
        </Button>
        <Button size="sm">Ship it</Button>
      </CardFooter>
    </Card>
  );
}

const TASKS = [
  { id: "home-t1", label: "Audit the empty states", done: true },
  { id: "home-t2", label: "Check contrast in dark mode", done: true },
  { id: "home-t3", label: "Ship the new tokens", done: false },
];

export function TeamPanel() {
  return (
    <Card className="gap-5 py-5">
      <CardHeader>
        <CardTitle>Design review</CardTitle>
        <CardDescription>Four people, due Friday.</CardDescription>
        <CardAction>
          <AvatarGroup>
            {["LZ", "MA", "TK", "RB"].map((n) => (
              <Avatar key={n} className="size-7">
                <AvatarFallback className="text-[11px]">{n}</AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Tabs defaultValue="tasks">
          <TabsList>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="tasks" className="grid gap-3 pt-2">
            {TASKS.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <Checkbox id={t.id} defaultChecked={t.done} />
                <Label htmlFor={t.id} className="font-normal">
                  {t.label}
                </Label>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="notes" className="pt-2">
            <Input aria-label="Note" placeholder="Add a note for the team" />
          </TabsContent>
        </Tabs>
        <div className="grid gap-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span className="font-mono text-muted-foreground">2 of 3</span>
          </div>
          <Progress value={66} aria-label="Progress" />
        </div>
      </CardContent>
      <CardFooter className="flex-wrap gap-2">
        <Badge variant="secondary">design</Badge>
        <Badge variant="outline">v2</Badge>
        <Button size="sm" className="ml-auto">
          Approve
        </Button>
      </CardFooter>
    </Card>
  );
}

/** The card the anatomy section takes apart. */
export function PublishCard() {
  return (
    <Card className="w-[min(25rem,76vw)]">
      <CardHeader>
        <CardTitle>Release 2.4</CardTitle>
        <CardDescription>Ships Thursday to 1,240 workspaces.</CardDescription>
        <CardAction>
          <Badge>Ready</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div className="flex justify-between text-sm">
          <span>Checks</span>
          <span className="text-muted-foreground tabular-nums">18 of 21</span>
        </div>
        <Progress value={86} aria-label="Checks passed" />
      </CardContent>
      <CardFooter className="gap-2">
        <Button>Publish</Button>
        <Button variant="ghost">Preview</Button>
      </CardFooter>
    </Card>
  );
}
