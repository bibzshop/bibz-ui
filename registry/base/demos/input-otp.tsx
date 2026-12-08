import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/registry/base/ui/input-otp";

export default function InputOTPDemo() {
  return (
    <InputOTP maxLength={6} aria-label="One-time code">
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
  );
}

export const props = [
  { name: "maxLength", type: "number", description: "Number of characters." },
  { name: "pattern", type: "string", description: "Allowed characters, e.g. REGEXP_ONLY_DIGITS from input-otp." },
  { name: "value / onChange", type: "string / (value: string) => void" },
];
