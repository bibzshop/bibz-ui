import * as React from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Textarea } from "@/registry/base/ui/textarea";

export default function TextareaDemo() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel htmlFor="textarea-message">What went wrong?</FieldLabel>
      <Textarea
        id="textarea-message"
        placeholder="The export stopped at page 12, then…"
        aria-describedby="textarea-hint"
        className="min-h-24"
      />
      <FieldDescription id="textarea-hint">Logs help. We answer within one business day.</FieldDescription>
    </Field>
  );
}

const LIMIT = 160;

export const variants = {
  "With a count": () => {
    const [bio, setBio] = React.useState(
      "Potter in Lisbon. I glaze on Tuesdays and write about clay the rest of the week.",
    );
    const left = LIMIT - bio.length;
    return (
      <Field className="w-full max-w-sm" data-invalid={left < 0 || undefined}>
        <div className="flex items-baseline justify-between gap-3">
          <FieldLabel htmlFor="textarea-bio">Bio</FieldLabel>
          <span
            id="textarea-bio-count"
            className={
              left < 0 ? "text-xs text-destructive tabular-nums" : "text-xs text-muted-foreground tabular-nums"
            }
          >
            {left} left
          </span>
        </div>
        <Textarea
          id="textarea-bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          aria-invalid={left < 0 || undefined}
          aria-describedby="textarea-bio-count"
        />
      </Field>
    );
  },
  States: () => (
    <div className="grid w-full max-w-sm gap-6">
      <Field data-invalid>
        <FieldLabel htmlFor="textarea-reason">Reason for the refund</FieldLabel>
        <Textarea id="textarea-reason" aria-invalid aria-describedby="textarea-reason-error" defaultValue="Broken" />
        <FieldError id="textarea-reason-error">Say a little more: at least 20 characters.</FieldError>
      </Field>
      <Field>
        <FieldLabel htmlFor="textarea-terms">Delivery note</FieldLabel>
        <Textarea
          id="textarea-terms"
          readOnly
          defaultValue="Leave the parcel with the concierge. The bell on the second floor does not work."
        />
      </Field>
      <Field data-disabled>
        <FieldLabel htmlFor="textarea-off">Internal comment</FieldLabel>
        <Textarea id="textarea-off" disabled placeholder="Only for editors" />
      </Field>
    </div>
  ),
};
