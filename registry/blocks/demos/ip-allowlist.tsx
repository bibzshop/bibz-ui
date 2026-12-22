import { DEFAULT_IP_RULES, IpAllowlist } from "@/registry/blocks/ui/ip-allowlist";

export const layout = "padded";

export default function IpAllowlistDemo() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <IpAllowlist />
    </div>
  );
}

export const variants = {
  "Open to everyone": () => (
    <div className="mx-auto w-full max-w-3xl">
      <IpAllowlist
        defaultRules={[
          {
            id: "wild-1",
            cidr: "0.0.0.0/0",
            label: "Temporary debugging",
            enabled: true,
            createdAt: "10m ago",
            lastMatchedAt: "Just now",
          },
          ...DEFAULT_IP_RULES.slice(0, 2),
        ]}
      />
    </div>
  ),
  "IPv6 only": () => (
    <div className="mx-auto w-full max-w-3xl">
      <IpAllowlist
        currentIp="2001:db8:42::1"
        defaultRules={[
          {
            id: "v6-1",
            cidr: "2001:db8::/32",
            label: "Backbone",
            enabled: true,
            createdAt: "Mar 2, 2026",
            lastMatchedAt: "1m ago",
          },
          {
            id: "v6-2",
            cidr: "2001:db8:cafe:1::/64",
            label: "Edge worker cluster",
            enabled: true,
            createdAt: "Feb 14, 2026",
            lastMatchedAt: "12m ago",
          },
        ]}
      />
    </div>
  ),
  Empty: () => (
    <div className="mx-auto w-full max-w-3xl">
      <IpAllowlist defaultRules={[]} />
    </div>
  ),
  Loading: () => (
    <div className="mx-auto w-full max-w-3xl">
      <IpAllowlist loading />
    </div>
  ),
};

export const props = [
  {
    name: "rules / defaultRules",
    type: "IpRule[]",
    default: "DEFAULT_IP_RULES",
    description: "Controlled or initial list of IPv4/IPv6 CIDR firewall rules.",
  },
  {
    name: "onRulesChange",
    type: "(rules: IpRule[]) => void",
    description: "Called whenever rules are added, toggled, imported, or deleted.",
  },
  {
    name: "currentIp",
    type: "string",
    default: '"198.51.100.24"',
    description: "The visitor's own address: offered in the dialog, marked “You” in the list.",
  },
  {
    name: "title / description",
    type: "string",
    description: "Optional heading and description shown in the header.",
  },
  { name: "loading", type: "boolean", description: "Skeleton rows instead of the list." },
  {
    name: "error / onRetry",
    type: "ReactNode / () => void",
    description: "Said instead of the list, with “Try again”.",
  },
];
