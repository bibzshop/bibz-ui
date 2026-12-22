import { TableUsers } from "@/registry/blocks/ui/table-users";

export const layout = "padded";

export default function TableUsersDemo() {
  return <TableUsers />;
}

export const variants = {
  Empty: () => <TableUsers users={[]} />,
  Loading: () => <TableUsers users={[]} loading />,
};

export const props = [
  { name: "users", type: "Member[]", description: "The rows; default the fixtures at the top of the file." },
  {
    name: "onRoleChange",
    type: "(id, role) => Promise<void>",
    description: "An inline role edit; rolls back if it throws.",
  },
  { name: "onRemove", type: "(ids) => Promise<void>", description: "Bulk delete; the owner always stays." },
  { name: "onInvite / onResendInvite / onSuspend", type: "function" },
  { name: "loading", type: "boolean", default: "false", description: "Skeleton rows while the first members load." },
  { name: "locale", type: "string", default: '"en-US"' },
];
