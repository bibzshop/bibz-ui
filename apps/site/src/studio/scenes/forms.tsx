/** The stage's form: every kind of field, one of them wrong. */

import { useId, useState } from "react";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { Checkbox } from "@/registry/base/ui/checkbox";
import { ChoiceCards } from "@/registry/base/ui/choice-cards";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import { NativeSelect, NativeSelectOption } from "@/registry/base/ui/native-select";
import { Slider } from "@/registry/base/ui/slider";
import { Switch } from "@/registry/base/ui/switch";
import { Textarea } from "@/registry/base/ui/textarea";
import { Leaf, Truck } from "@/registry/core/lib/icons";

export function FormsScene() {
  const id = useId();
  const [zip, setZip] = useState("7500");
  const [guests, setGuests] = useState([6]);
  const [way, setWay] = useState("bike");
  const wrong = !/^\d{5}$/.test(zip);
  return (
    <div data-enter className="mx-auto w-full max-w-4xl space-y-6 p-4 @3xl:py-10">
      <h2 className="text-2xl font-semibold type-display">Order a dinner</h2>
      <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Where and when</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 @lg:grid-cols-2">
            <Field className="@lg:col-span-2">
              <FieldLabel htmlFor={`${id}-street`}>Address</FieldLabel>
              <Input id={`${id}-street`} defaultValue="14 rue des Martyrs" autoComplete="off" />
            </Field>
            <Field data-invalid={wrong || undefined}>
              <FieldLabel htmlFor={`${id}-zip`}>Postcode</FieldLabel>
              <Input
                id={`${id}-zip`}
                inputMode="numeric"
                autoComplete="off"
                value={zip}
                aria-invalid={wrong || undefined}
                onChange={(e) => setZip(e.target.value)}
              />
              {wrong ? (
                <FieldError>Five digits, please.</FieldError>
              ) : (
                <FieldDescription>We deliver there.</FieldDescription>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-time`}>Time</FieldLabel>
              <NativeSelect id={`${id}-time`} defaultValue="8">
                <NativeSelectOption value="7">7:00 PM</NativeSelectOption>
                <NativeSelectOption value="8">8:00 PM</NativeSelectOption>
                <NativeSelectOption value="9">9:00 PM</NativeSelectOption>
              </NativeSelect>
            </Field>
            <ChoiceCards
              aria-label="Delivery"
              className="@lg:col-span-2"
              value={way}
              onValueChange={setWay}
              columns={2}
              items={[
                { value: "bike", title: "By bike", description: "Forty minutes.", icon: <Leaf />, meta: "Free" },
                { value: "van", title: "By van", description: "Kept warm.", icon: <Truck />, meta: "$8" },
              ]}
            />
            <Field className="@lg:col-span-2">
              <FieldLabel htmlFor={`${id}-note`}>A word for the kitchen</FieldLabel>
              <Textarea id={`${id}-note`} rows={3} placeholder="Allergies, a birthday…" />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your table</CardTitle>
            <CardDescription>$32 for each guest</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="font-medium">Guests</span>
                <span className="text-muted-foreground tabular-nums">{guests[0]}</span>
              </div>
              <Slider aria-label="Guests" value={guests} onValueChange={setGuests} min={1} max={12} />
            </div>
            <Label className="leading-normal font-normal flex items-center justify-between gap-3">
              <span className="font-medium">Wine with it</span>
              <Switch defaultChecked />
            </Label>
            <Label className="leading-normal font-normal flex items-center gap-2.5">
              <Checkbox defaultChecked /> Bring cutlery
            </Label>
            <Label className="leading-normal font-normal flex items-center gap-2.5 text-muted-foreground">
              <Checkbox disabled /> Late delivery, sold out
            </Label>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <span className="font-medium">Total</span>
              <span className="text-2xl font-semibold tabular-nums type-display">
                ${(guests[0] ?? 1) * 32 + (way === "van" ? 8 : 0)}
              </span>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" disabled={wrong}>
              Order
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
