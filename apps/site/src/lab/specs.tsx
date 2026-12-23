/** How each base control is put in a state. What is not here shows its demo in the states any demo can take. */
import type { ReactNode } from "react";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { PasswordInput } from "@/registry/base/ui/password-input";
import { Progress } from "@/registry/base/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/registry/base/ui/radio-group";
import { SearchInput } from "@/registry/base/ui/search-input";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import { Textarea } from "@/registry/base/ui/textarea";
import { Toggle } from "@/registry/base/ui/toggle";
import { ToggleChip } from "@/registry/base/ui/toggle-chip";
import { Bold, Pencil, Trash2 } from "@/registry/core/lib/icons";

export const STATES = [
  { id: "default", name: "Default" },
  { id: "hover", name: "Hover" },
  { id: "focus", name: "Focus" },
  { id: "active", name: "Pressed" },
  { id: "disabled", name: "Disabled" },
  { id: "loading", name: "Loading" },
  { id: "error", name: "Error" },
  { id: "long", name: "Long text" },
  { id: "rtl", name: "Right to left" },
] as const;
export type StateId = (typeof STATES)[number]["id"];

export interface Spec {
  /** The states that make sense beyond the five of any control and right to left. */
  readonly also?: readonly ("loading" | "error" | "long")[];
  readonly render: (s: {
    disabled: boolean;
    loading: boolean;
    error: true | undefined;
    long: boolean;
    rtl: boolean;
  }) => ReactNode;
}

const LONG = "Send the quarterly report to everyone in the northern region";
const RTL = "أرسل التقرير";
const say = (short: string, s: { long: boolean; rtl: boolean }) => (s.long ? LONG : s.rtl ? RTL : short);
const row = "flex w-full items-center justify-center gap-2 font-normal leading-normal";

export const SPECS: Readonly<Record<string, Spec>> = {
  button: {
    also: ["loading", "error", "long"],
    render: (s) => (
      <div className="flex max-w-full flex-wrap justify-center gap-2">
        {(["default", "secondary", "soft", "outline", "ghost", "destructive"] as const).map((variant) => (
          <Button
            key={variant}
            type="button"
            variant={variant}
            disabled={s.disabled}
            loading={s.loading}
            aria-invalid={s.error}
            className="max-w-full"
          >
            <span className="truncate">
              {say(variant === "default" ? "Primary" : variant.replace(/^./, (c) => c.toUpperCase()), s)}
            </span>
          </Button>
        ))}
      </div>
    ),
  },
  "icon-button": {
    also: ["loading"],
    render: (s) => (
      <div className="flex gap-2">
        <IconButton label="Edit" variant="default" disabled={s.disabled} loading={s.loading}>
          <Pencil />
        </IconButton>
        <IconButton label="Edit" variant="outline" disabled={s.disabled} loading={s.loading}>
          <Pencil />
        </IconButton>
        <IconButton label="Delete" disabled={s.disabled} loading={s.loading}>
          <Trash2 />
        </IconButton>
      </div>
    ),
  },
  input: {
    also: ["error", "long"],
    render: (s) => (
      <div className="grid w-full gap-2">
        <Input aria-label="Name" disabled={s.disabled} aria-invalid={s.error} defaultValue={say("Ada Lindqvist", s)} />
        <Input
          aria-label="Email"
          disabled={s.disabled}
          aria-invalid={s.error}
          placeholder={say("you@example.com", s)}
        />
      </div>
    ),
  },
  "password-input": {
    also: ["error"],
    render: (s) => (
      <PasswordInput aria-label="Password" disabled={s.disabled} aria-invalid={s.error} defaultValue="correct horse" />
    ),
  },
  "search-input": {
    also: ["loading", "long"],
    render: (s) => (
      <SearchInput aria-label="Search" disabled={s.disabled} loading={s.loading} defaultValue={say("Invoices", s)} />
    ),
  },
  textarea: {
    also: ["error", "long"],
    render: (s) => (
      <Textarea
        aria-label="Message"
        disabled={s.disabled}
        aria-invalid={s.error}
        defaultValue={s.long ? `${LONG}. ${LONG}. ${LONG}.` : say("Two lines are enough.", s)}
      />
    ),
  },
  "native-select": {
    also: ["error", "long"],
    render: (s) => (
      <NativeSelect aria-label="Plan" disabled={s.disabled} aria-invalid={s.error} className="w-full">
        <NativeSelectOption>{say("Team", s)}</NativeSelectOption>
        <NativeSelectOption>Studio</NativeSelectOption>
      </NativeSelect>
    ),
  },
  select: {
    also: ["error", "long"],
    render: (s) => (
      <Select defaultValue="a" disabled={s.disabled} dir={s.rtl ? "rtl" : "ltr"}>
        <SelectTrigger aria-label="Plan" aria-invalid={s.error} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">{say("Team", s)}</SelectItem>
          <SelectItem value="b">Studio</SelectItem>
        </SelectContent>
      </Select>
    ),
  },
  checkbox: {
    also: ["error", "long"],
    render: (s) => (
      <div className="grid gap-2.5">
        {[true, false].map((on) => (
          <Label key={String(on)} className={row}>
            <Checkbox defaultChecked={on} disabled={s.disabled} aria-invalid={s.error} />
            <span className="flex-1">{say(on ? "Bring cutlery" : "Leave at the door", s)}</span>
          </Label>
        ))}
      </div>
    ),
  },
  "radio-group": {
    also: ["error", "long"],
    render: (s) => (
      <RadioGroup defaultValue="a" disabled={s.disabled} aria-label="Delivery" dir={s.rtl ? "rtl" : "ltr"}>
        {["a", "b"].map((v) => (
          <Label key={v} className={row}>
            <RadioGroupItem value={v} aria-invalid={s.error} />
            <span className="flex-1">{say(v === "a" ? "By bike" : "By van", s)}</span>
          </Label>
        ))}
      </RadioGroup>
    ),
  },
  switch: {
    also: ["long"],
    render: (s) => (
      <div className="grid gap-2.5">
        {[true, false].map((on) => (
          <Label key={String(on)} className={row}>
            <span className="flex-1">{say(on ? "Mentions" : "Product news", s)}</span>
            <Switch defaultChecked={on} disabled={s.disabled} />
          </Label>
        ))}
      </div>
    ),
  },
  slider: {
    render: (s) => <Slider aria-label="Volume" defaultValue={[60]} disabled={s.disabled} dir={s.rtl ? "rtl" : "ltr"} />,
  },
  toggle: {
    render: (s) => (
      <div className="flex gap-2">
        <Toggle aria-label="Bold" defaultPressed disabled={s.disabled}>
          <Bold />
        </Toggle>
        <Toggle aria-label="Bold, off" variant="outline" disabled={s.disabled}>
          <Bold />
        </Toggle>
      </div>
    ),
  },
  "toggle-chip": {
    also: ["long"],
    render: (s) => (
      <div className="flex max-w-full flex-wrap justify-center gap-2">
        <ToggleChip pressed disabled={s.disabled} count={4}>
          {say("Open", s)}
        </ToggleChip>
        <ToggleChip pressed={false} disabled={s.disabled}>
          {say("Closed", s)}
        </ToggleChip>
      </div>
    ),
  },
  "segmented-control": {
    also: ["long"],
    render: (s) => (
      <SegmentedControl<string>
        label="Range"
        value="week"
        onValueChange={() => {}}
        disabled={s.disabled}
        options={[
          { value: "day", label: say("Day", s) },
          { value: "week", label: say("Week", s) },
          { value: "month", label: say("Month", s) },
        ]}
      />
    ),
  },
  tabs: {
    also: ["long"],
    render: (s) => (
      <Tabs defaultValue="a" dir={s.rtl ? "rtl" : "ltr"} className="max-w-full">
        <TabsList className="max-w-full">
          <TabsTrigger aria-controls={undefined} value="a" disabled={s.disabled}>
            <span className="truncate">{say("Account", s)}</span>
          </TabsTrigger>
          <TabsTrigger aria-controls={undefined} value="b" disabled={s.disabled}>
            <span className="truncate">{say("Team", s)}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    ),
  },
  badge: {
    also: ["long"],
    render: (s) => (
      <div className="flex max-w-full flex-wrap justify-center gap-2">
        <Badge>{say("New", s)}</Badge>
        <Badge variant="secondary">{say("Draft", s)}</Badge>
        <Badge variant="outline">{say("Private", s)}</Badge>
      </div>
    ),
  },
  progress: {
    render: () => <Progress value={64} aria-label="Upload" />,
  },
};
/** Nothing to hover or to press in these. */
export const STILL: ReadonlySet<string> = new Set(["badge", "progress"]);
