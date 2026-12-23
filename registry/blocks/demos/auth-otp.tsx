import { AuthOtp } from "@/registry/blocks/ui/auth-otp";

export const layout = "fullscreen";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A fake server: the code is 424242. */
async function verify(code: string) {
  await wait(700);
  return code === "424242" ? undefined : "That code isn’t right. Check the latest email and try again.";
}

export default function AuthOtpDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <AuthOtp layout="split" onVerify={verify} onResend={() => wait(400)} onBack={() => {}} />
    </div>
  );
}

export const variants = {
  Centered: () => (
    <div className="h-svh overflow-y-auto">
      <AuthOtp onVerify={verify} onResend={() => wait(400)} onBack={() => {}} />
    </div>
  ),
  "Wrong code": () => (
    <div>
      <AuthOtp
        destination="+33 6 •• •• •• 42"
        error="That code expired. We sent you a new one."
        resendDelay={0}
        onVerify={verify}
        onResend={() => wait(400)}
      />
    </div>
  ),
};

export const props = [
  { name: "destination", type: "string", description: "Where the code went, already masked." },
  { name: "length", type: "number", default: "6" },
  {
    name: "onVerify",
    type: "(code, { trust, backup }) => void | string | Promise",
    description: "Called when the boxes are full or on Verify; return an error message to refuse.",
  },
  { name: "onResend", type: "() => …", description: "The resend link, after `resendDelay` seconds." },
  { name: "resendDelay", type: "number", default: "30" },
  { name: "allowBackup", type: "boolean", default: "true", description: "The backup-code switch." },
  { name: "onBack", type: "() => void" },
  { name: "error", type: "string" },
  { name: "layout / brand / aside / footer / labels", type: "…", description: "As in `auth-login`." },
];
