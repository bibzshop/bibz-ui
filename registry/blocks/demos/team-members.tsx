import { TeamMembers } from "@/registry/blocks/ui/team-members";

export const layout = "padded";

export default function TeamMembersDemo() {
  return <TeamMembers />;
}

export const variants = {
  "Pending invites tab": () => <TeamMembers defaultTab="invites" seatLimit={10} />,
  "Near seat limit": () => <TeamMembers seatLimit={8} planName="Starter · 8 seats" />,
};

export const props = [
  {
    name: "initialMembers",
    type: "TeamMember[]",
    description: "Active and suspended workspace members with roles and 2FA flags.",
  },
  { name: "initialInvites", type: "TeamInvite[]", description: "Pending email invitations shown in the Invites tab." },
  {
    name: "seatLimit",
    type: "number",
    default: "12",
    description: "Total available seats visualized by DotMeter and enforced on invite.",
  },
  {
    name: "planName",
    type: "string",
    default: '"Business plan"',
    description: "Badge shown beside the seat allocation meter.",
  },
  {
    name: "defaultTab",
    type: '"members" | "invites"',
    default: '"members"',
    description: "Initial active roster tab.",
  },
  {
    name: "onInvite / onRoleChange / onRemoveMember",
    type: "callbacks",
    description: "Lifecycle hooks fired when members are invited, updated, or removed.",
  },
  {
    name: "onResendInvite / onRevokeInvite",
    type: "(inviteId: string) => void",
    description: "Callbacks for pending invite actions.",
  },
];
