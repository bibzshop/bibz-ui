import { AuthSignup } from "@/registry/blocks/ui/auth-signup";

export const layout = "fullscreen";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A fake server: one address is already taken. */
async function register({ email }: { email: string }) {
  await wait(800);
  return email === "camille@halden.io" ? "An account already exists for camille@halden.io." : undefined;
}

const noop = () => {};

export default function AuthSignupDemo() {
  return (
    <div className="h-full overflow-y-auto">
      <AuthSignup onSubmit={register} onSignIn={noop} onEnterCode={noop} onProvider={() => wait(1500)} />
    </div>
  );
}

export const variants = {
  "Split screen": () => (
    <div className="h-full overflow-y-auto">
      <AuthSignup layout="split" onSubmit={register} onSignIn={noop} onEnterCode={noop} />
    </div>
  ),
  "Email already taken": () => (
    <div className="h-full overflow-y-auto">
      <AuthSignup
        providers={[]}
        onPasskey={null}
        defaultValues={{ name: "Camille Durand", email: "camille@halden.io", password: "Lantern-42-orbit" }}
        error="An account already exists for camille@halden.io."
        onSubmit={register}
        onSignIn={noop}
      />
    </div>
  ),
};

export const props = [
  { name: "layout", type: '"centered" | "split"', default: '"centered"' },
  { name: "providers", type: "{ id, label, icon }[]", description: "The OAuth buttons; `[]` for none." },
  { name: "onProvider", type: "(id) => void | string | Promise", description: "Return an error message to show it." },
  { name: "onPasskey", type: "(() => …) | null", description: "The passkey button; `null` hides it." },
  {
    name: "onSubmit",
    type: "({ name, email, password }) => …",
    description: "Return an error message to show it; otherwise “Confirm your email”.",
  },
  { name: "onSignIn", type: "() => void", description: "The “Sign in” link." },
  { name: "onEnterCode", type: "(email) => void", description: "The confirmation state's button, e.g. to `auth-otp`." },
  { name: "minLength", type: "number", default: "10", description: "Password length for the checklist and the meter." },
  { name: "defaultValues", type: "Partial<{ name, email, password }>" },
  { name: "error", type: "string", description: "A form-level error from outside." },
  { name: "brand / aside / footer", type: "ReactNode" },
  { name: "labels", type: "Partial<AuthSignupLabels>" },
];
