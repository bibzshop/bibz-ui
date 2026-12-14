import { Label } from "@/registry/base/ui/label";
import { Textarea } from "@/registry/base/ui/textarea";

export default function TextareaDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-2">
        <Label htmlFor="textarea-message">Your message</Label>
        <Textarea id="textarea-message" placeholder="Tell us what you are building." aria-describedby="textarea-hint" />
        <p id="textarea-hint" className="text-sm text-muted-foreground">
          We reply within one business day.
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="textarea-bio">Bio</Label>
        <Textarea id="textarea-bio" aria-invalid aria-describedby="textarea-error" defaultValue="Hi" />
        <p id="textarea-error" className="text-sm text-destructive">
          Write at least 20 characters.
        </p>
      </div>
    </div>
  );
}
