import { Button } from "@/registry/base/ui/button";
import { Field, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Building2, Fingerprint, Orbit } from "@/registry/core/lib/icons";
import {
  AuthAside,
  AuthBrand,
  AuthDescription,
  AuthDivider,
  AuthFooter,
  AuthHeader,
  AuthProviderButton,
  AuthProviders,
  AuthShell,
  AuthStep,
  AuthSubmit,
  AuthSwitch,
  AuthTitle,
} from "@/registry/patterns/ui/auth-shell";

export const layout = "fullscreen";

function Form() {
  return (
    <>
      <AuthHeader>
        <AuthStep>Orbit admin</AuthStep>
        <AuthTitle>Sign in to the console</AuthTitle>
        <AuthDescription>Staff accounts only. Your organisation’s SSO is the fastest way in.</AuthDescription>
      </AuthHeader>
      <AuthProviders>
        <AuthProviderButton icon={<Building2 aria-hidden />} lastUsed>
          Continue with SSO
        </AuthProviderButton>
        <AuthProviderButton icon={<Fingerprint aria-hidden />}>Use a passkey</AuthProviderButton>
      </AuthProviders>
      <AuthDivider />
      <form className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
        <Field>
          <FieldLabel htmlFor="shell-email">Email</FieldLabel>
          <Input id="shell-email" type="email" placeholder="you@orbit.dev" />
        </Field>
        <AuthSubmit>Continue</AuthSubmit>
      </form>
      <AuthSwitch>
        Need access? <a href="#request">Ask an admin</a>
      </AuthSwitch>
    </>
  );
}

const brand = <AuthBrand logo={<Orbit />} name="Orbit" />;
const footer = (
  <AuthFooter>
    <a href="#status">Status</a>
    <a href="#security">Security</a>
  </AuthFooter>
);

export default function AuthShellDemo() {
  return (
    <div className="h-full overflow-y-auto">
      <AuthShell brand={brand} footer={footer}>
        <Form />
      </AuthShell>
    </div>
  );
}

export const variants = {
  "Split, with an aside": () => (
    <div className="h-full overflow-y-auto">
      <AuthShell
        layout="split"
        brand={brand}
        footer={footer}
        aside={
          <AuthAside
            eyebrow="Orbit console"
            headline="Ship config changes with a second pair of eyes."
            tagline="Every change is reviewed, versioned and reversible."
            meta={["Audit log", "Four-eyes approvals", "Instant rollback"]}
          />
        }
      >
        <Form />
      </AuthShell>
    </div>
  ),
  "Pending provider": () => (
    <div className="w-80">
      <AuthProviders>
        <AuthProviderButton icon={<Building2 aria-hidden />} pending>
          Continue with SSO
        </AuthProviderButton>
        <Button variant="ghost">Cancel</Button>
      </AuthProviders>
    </div>
  ),
};

export const props = [
  {
    name: "AuthShell layout",
    type: '"centered" | "split"',
    default: '"centered"',
    description: "A card in the middle, or the form column beside an aside (from `lg`).",
  },
  {
    name: "AuthShell brand / aside / footer",
    type: "ReactNode",
    description: "Top-left mark, the split layout's panel, the small print.",
  },
  {
    name: "AuthBrand logo / name / asChild",
    type: "ReactNode / ReactNode / boolean",
    description: "A logo tile and a name; `asChild` to make it a link.",
  },
  { name: "AuthAlert tone", type: '"error" | "info"', default: '"error"' },
  { name: "AuthProviders columns", type: "1 | 2", default: "1", description: "One column or two." },
  {
    name: "AuthProviderButton icon / lastUsed / pending",
    type: "ReactNode / boolean | string / boolean",
    description: "The provider's mark (yours), a “Last used” badge, a spinner.",
  },
  {
    name: "AuthSubmit pending / pendingLabel / arrow",
    type: "boolean / ReactNode / boolean",
    description: "A full-width submit with a spinner and a trailing arrow.",
  },
  {
    name: "AuthAside eyebrow / headline / tagline / meta / footer",
    type: "…",
    description: "The copy of the art panel; children are the artwork (default a dotted field in the accent).",
  },
];
