import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/base/ui/alert-dialog";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { LogOut, Trash2 } from "@/registry/core/lib/icons";

export default function AlertDialogDemo() {
  return (
    <AlertDialog>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Atlas redesign</CardTitle>
          <CardDescription>38 files, 4 members. Last edited yesterday.</CardDescription>
          <CardAction>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm">
                Delete…
              </Button>
            </AlertDialogTrigger>
          </CardAction>
        </CardHeader>
      </Card>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete “Atlas redesign”?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the project, its 38 files and its comment history. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Delete project</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const variants = {
  Small: () => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <LogOut /> Sign out
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of this device?</AlertDialogTitle>
          <AlertDialogDescription>Two drafts are not synced yet. They stay on this device.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>
          <AlertDialogAction>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
};

export const props = [
  { name: "size", type: '"default" | "sm"', default: '"default"', description: "On AlertDialogContent." },
  {
    name: "variant",
    type: "Button variant",
    default: '"default" | "outline"',
    description: "On AlertDialogAction and AlertDialogCancel.",
  },
];
