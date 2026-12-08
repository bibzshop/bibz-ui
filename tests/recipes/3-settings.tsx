/**
 * Settings page: a form with fields, a select, a switch and a toast
 * Add: field input select switch button sonner
 * `Field` lays out label, control, description and error. For validation, use `form` (react-hook-form) with the same controls.
 */
import { toast } from "sonner";
import { Button } from "@/registry/base/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Toaster } from "@/registry/base/ui/sonner";
import { Switch } from "@/registry/base/ui/switch";

export default function SettingsPage() {
  return (
    <form
      className="mx-auto w-full max-w-lg p-6"
      onSubmit={(e) => {
        e.preventDefault();
        toast.success("Settings saved");
      }}
    >
      <FieldSet>
        <FieldLegend>Workspace</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" name="name" defaultValue="Acme" />
            <FieldDescription>Shown in the sidebar and in emails.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="language">Language</FieldLabel>
            <Select name="language" defaultValue="en">
              <SelectTrigger id="language">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field orientation="horizontal">
            <Switch id="digest" name="digest" defaultChecked />
            <FieldLabel htmlFor="digest">Weekly digest</FieldLabel>
          </Field>
        </FieldGroup>
      </FieldSet>
      <Button type="submit" className="mt-6">
        Save
      </Button>
      <Toaster />
    </form>
  );
}
