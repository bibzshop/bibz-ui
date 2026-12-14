import { Separator } from "@/registry/base/ui/separator";

export default function SeparatorDemo() {
  return (
    <div className="w-80 max-w-full rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow) surface-raised">
      <div className="space-y-1">
        <h4 className="text-sm font-medium">Bibz UI</h4>
        <p className="text-sm text-muted-foreground">An open-source component library.</p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4 text-sm">
        <span>Blog</span>
        <Separator orientation="vertical" />
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Source</span>
      </div>
    </div>
  );
}
