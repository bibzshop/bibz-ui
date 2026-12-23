import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { FieldDescription, FieldLabel } from "@/registry/base/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  type InputOTPStatus,
} from "@/registry/base/ui/input-otp";

export default function InputOTPDemo() {
  return (
    <div className="grid w-full max-w-xs gap-2">
      <FieldLabel id="otp-label">Verification code</FieldLabel>
      <InputOTP maxLength={6} aria-labelledby="otp-label" aria-describedby="otp-hint">
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={3} />
          <InputOTPSlot index={4} />
          <InputOTPSlot index={5} />
        </InputOTPGroup>
      </InputOTP>
      <FieldDescription id="otp-hint">Sent to a***@example.com. It lasts ten minutes.</FieldDescription>
    </div>
  );
}

function CodeSlotsVariant() {
  const [value, setValue] = React.useState("4829");
  const [status, setStatus] = React.useState<InputOTPStatus>("default");

  const handleChange = (next: string) => {
    setValue(next);
    if (next.length < 6) {
      setStatus("default");
    } else {
      setStatus(next === "482910" ? "success" : "error");
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <InputOTP maxLength={6} value={value} onChange={handleChange} status={status} aria-label="Verification code">
        <InputOTPGroup className="gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <InputOTPSlot key={i} index={i} className="rounded-(--field-radius) border" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <Button
          size="sm"
          variant={status === "default" ? "default" : "outline"}
          onClick={() => {
            setValue("4829");
            setStatus("default");
          }}
        >
          Default
        </Button>
        <Button
          size="sm"
          variant={status === "success" ? "default" : "outline"}
          onClick={() => {
            setValue("482910");
            setStatus("success");
          }}
        >
          Success
        </Button>
        <Button
          size="sm"
          variant={status === "error" ? "default" : "outline"}
          onClick={() => {
            setValue("482999");
            setStatus("error");
          }}
        >
          Error
        </Button>
      </div>
    </div>
  );
}

export const variants = {
  CodeSlots: CodeSlotsVariant,
};

export const props = [
  { name: "maxLength", type: "number", description: "Number of characters." },
  { name: "pattern", type: "string", description: "Allowed characters, e.g. REGEXP_ONLY_DIGITS from input-otp." },
  { name: "value / onChange", type: "string / (value: string) => void" },
  {
    name: "animated",
    type: "boolean",
    default: "true",
    description: "Spring character pop, error shake, and success pulse.",
  },
  {
    name: "status",
    type: '"default" | "success" | "error"',
    default: '"default"',
    description: "Validation visual feedback state.",
  },
];
