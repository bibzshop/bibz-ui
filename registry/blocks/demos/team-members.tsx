import { TeamMembers } from "@/registry/blocks/ui/team-members";

export const layout = "padded";

export default function TeamMembersDemo() {
  return <TeamMembers className="mx-auto w-full max-w-3xl" />;
}

export const variants = {
  Invited: () => <TeamMembers className="mx-auto w-full max-w-3xl" defaultTab="invites" seatLimit={10} />,
  "No seat left": () => <TeamMembers className="mx-auto w-full max-w-3xl" seatLimit={7} planName="Starter plan" />,
  Loading: () => <TeamMembers className="mx-auto w-full max-w-3xl" loading />,
};

export const props = [
  {
    name: "members / invites",
    type: "TeamMember[] / TeamInvite[]",
    description: "The app holds the lists: update them from the callbacks.",
  },
  {
    name: "initialMembers",
    type: "TeamMember[]",
    description: "Name, email, role, status, two-factor and last activity of each person.",
  },
  { name: "initialInvites", type: "TeamInvite[]", description: "Invitations that wait for an answer." },
  { name: "seatLimit", type: "number", default: "12", description: "Seats of the plan; no invitation goes past it." },
  { name: "planName", type: "string", default: '"Business plan"', description: "Over the seats." },
  { name: "defaultTab", type: '"members" | "invites"', default: '"members"' },
  { name: "loading", type: "boolean", description: "Skeleton rows instead of the list." },
  {
    name: "error / onRetry",
    type: "ReactNode / () => void",
    description: "Said instead of the list, with “Try again”.",
  },
  { name: "onInvite", type: "(invite: TeamInvite) => void" },
  { name: "onRoleChange", type: "(memberId, role) => void" },
  { name: "onSuspendChange", type: "(memberId, suspended) => void" },
  { name: "onRemoveMember", type: "(memberId) => void", description: "After the confirmation." },
  { name: "onResendInvite / onRevokeInvite", type: "(inviteId) => void" },
];
