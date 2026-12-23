import { AuthForgotPassword } from "@/registry/blocks/ui/auth-forgot-password";

export const layout = "fullscreen";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function AuthForgotPasswordDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <AuthForgotPassword layout="split" onRequest={() => wait(700)} onBack={() => {}} />
    </div>
  );
}

export const variants = {
  Centered: () => (
    <div className="h-svh overflow-y-auto">
      <AuthForgotPassword onRequest={() => wait(700)} onBack={() => {}} />
    </div>
  ),
  "New password (the link's page)": () => (
    <div>
      <AuthForgotPassword step="reset" onReset={() => wait(700)} onBack={() => {}} />
    </div>
  ),
  "Link expired": () => (
    <div>
      <AuthForgotPassword
        error="This reset link has expired. Enter your email to get a new one."
        defaultEmail="camille@halden.io"
        onRequest={() => wait(700)}
        onBack={() => {}}
      />
    </div>
  ),
};

export const props = [
  {
    name: "step",
    type: '"request" | "reset"',
    default: '"request"',
    description: "Ask for the link, or choose the new password.",
  },
  { name: "onRequest", type: "(email) => void | string | Promise", description: "Then “Check your inbox”." },
  { name: "onReset", type: "(password) => void | string | Promise", description: "Then “Password updated”." },
  { name: "onBack", type: "() => void", description: "Back to sign in." },
  { name: "minLength", type: "number", default: "10" },
  { name: "error", type: "string", description: "Shown from the start, e.g. an expired link." },
  { name: "layout / brand / aside / footer / labels", type: "…", description: "As in `auth-login`." },
];
