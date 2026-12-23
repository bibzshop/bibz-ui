import { Onboarding } from "@/registry/blocks/ui/onboarding";

export const layout = "fullscreen";

export default function OnboardingDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <Onboarding onSkipAll={() => {}} onFinish={() => {}} />
    </div>
  );
}

export const variants = {
  "Choice step": () => <Onboarding defaultStep="use" onSkipAll={() => {}} />,
  "Invite step": () => (
    <Onboarding
      defaultStep="invite"
      defaultValues={{ workspace: "Halden", slug: "halden", invites: ["ines@halden.io", "hugo@halden.io"] }}
    />
  ),
  Done: () => (
    <Onboarding
      defaultStep="done"
      defaultValues={{ workspace: "Halden", slug: "halden", invites: ["ines@halden.io", "hugo@halden.io"] }}
    />
  ),
};

export const props = [
  {
    name: "step / defaultStep / onStepChange",
    type: '"welcome" | "use" | "workspace" | "invite" | "done"',
    default: '"welcome"',
    description: "The current screen; control it to keep it in the URL.",
  },
  {
    name: "values / defaultValues / onValuesChange",
    type: "{ use, workspace, slug, size, invites, role }",
    description: "The answers so far.",
  },
  { name: "choices", type: "{ value, label, description, icon }[]", description: "The choice step's cards." },
  { name: "name", type: "string", description: "The first name in the welcome." },
  { name: "domain", type: "string", default: '"fieldnote.app/"', description: "Shown before the workspace address." },
  { name: "onFinish", type: "(values) => void", description: "“Open my workspace” on the last screen." },
  { name: "onSkipAll", type: "() => void", description: "“Skip setup”, hidden when absent." },
  { name: "brand", type: "ReactNode", description: "Top-left mark." },
  {
    name: "aside",
    type: "ReactNode | null",
    description: "The side of a wide page. By default the workspace taking shape; `null` for none.",
  },
];
