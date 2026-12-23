import { AuthLogin } from "@/registry/blocks/ui/auth-login";

export const layout = "fullscreen";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A fake server: any password but "fieldnote-2026" is refused. */
async function signIn({ password }: { password: string }) {
  await wait(700);
  return password === "fieldnote-2026" ? undefined : "Wrong email or password. Two more tries before a 15-minute lock.";
}

const noop = () => {};

export default function AuthLoginDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <AuthLogin
        layout="split"
        lastUsed="passkey"
        onSubmit={signIn}
        onMagicLink={() => wait(600)}
        onProvider={() => wait(1500)}
        onForgotPassword={noop}
        onSignUp={noop}
      />
    </div>
  );
}

export const variants = {
  Centered: () => (
    <div className="h-svh overflow-y-auto">
      <AuthLogin
        lastUsed="passkey"
        onSubmit={signIn}
        onMagicLink={() => wait(600)}
        onProvider={() => wait(1500)}
        onForgotPassword={noop}
        onSignUp={noop}
      />
    </div>
  ),
  "Magic link": () => (
    <div>
      <AuthLogin defaultMode="magic-link" onMagicLink={() => wait(600)} onSignUp={noop} />
    </div>
  ),
  "Error from the server": () => (
    <div>
      <AuthLogin
        defaultEmail="camille@halden.io"
        error="Your session expired after 30 days. Sign in again to continue."
        onSubmit={signIn}
        onForgotPassword={noop}
      />
    </div>
  ),
  "Email only": () => (
    <div>
      <AuthLogin providers={[]} onPasskey={null} onMagicLink={null} onSubmit={signIn} onForgotPassword={noop} />
    </div>
  ),
};

export const props = [
  {
    name: "layout",
    type: '"centered" | "split"',
    default: '"centered"',
    description: "A card in the middle, or the form beside an aside panel.",
  },
  {
    name: "mode / defaultMode",
    type: '"password" | "magic-link"',
    default: '"password"',
    description: "Password form or magic link; `onModeChange` when the user switches.",
  },
  {
    name: "providers",
    type: "{ id, label, icon }[]",
    description: "The OAuth buttons; `[]` for none. Default two placeholders.",
  },
  {
    name: "onProvider",
    type: "(id) => void | string | Promise",
    description: "An OAuth button; return an error message to show it.",
  },
  { name: "onPasskey", type: "(() => …) | null", description: "The passkey button; `null` hides it." },
  {
    name: "onSubmit",
    type: "({ email, password, remember }) => …",
    description: "The password form; return an error message to show it.",
  },
  {
    name: "onMagicLink",
    type: "((email) => …) | null",
    description: "Sends the link, then shows “Check your inbox”; `null` hides the option.",
  },
  { name: "onForgotPassword / onSignUp", type: "() => void", description: "The links; hidden when absent." },
  { name: "lastUsed", type: "string", description: 'A provider id, or "passkey", marked “Last used”.' },
  { name: "error", type: "string", description: "A form-level error from outside." },
  {
    name: "brand / aside / footer",
    type: "ReactNode",
    description: "The shell's slots; default the fixtures at the top of the file.",
  },
  { name: "labels", type: "Partial<AuthLoginLabels>", description: "Every string, English by default." },
];
