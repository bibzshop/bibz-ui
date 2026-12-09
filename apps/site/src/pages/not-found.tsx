import { Link } from "react-router";
import { Button } from "@/registry/base/ui/button";

export function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-32 text-center">
      <h1 className="text-4xl font-semibold type-display">Not found</h1>
      <p className="mt-3 text-muted-foreground">No page, and no component, by that name.</p>
      <Button className="mt-6" asChild>
        <Link to="/components">All components</Link>
      </Button>
    </main>
  );
}
