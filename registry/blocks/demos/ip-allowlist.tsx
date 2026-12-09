import { DEFAULT_IP_RULES, IpAllowlist } from "@/registry/blocks/ui/ip-allowlist";

export const layout = "padded";

export default function IpAllowlistDemo() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <IpAllowlist />
    </div>
  );
}

export const variants = {
  "Wildcard exposure alert": () => (
    <div className="mx-auto w-full max-w-4xl">
      <IpAllowlist
        defaultRules={[
          {
            id: "wild-1",
            cidr: "0.0.0.0/0",
            label: "Temporary debug override",
            enabled: true,
            createdAt: "10m ago",
            lastMatchedAt: "Just now",
          },
          ...DEFAULT_IP_RULES.slice(0, 2),
        ]}
      />
    </div>
  ),
  "IPv6-only fleet": () => (
    <div className="mx-auto w-full max-w-4xl">
      <IpAllowlist
        currentIp="2001:db8:42::1"
        defaultRules={[
          {
            id: "v6-1",
            cidr: "2001:db8::/32",
            label: "Core backbone allocation",
            enabled: true,
            createdAt: "Mar 02, 2026",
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
    <div className="mx-auto w-full max-w-4xl">
      <IpAllowlist defaultRules={[]} />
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
    description: "IP address added by the one-click 'Add current IP' shortcut.",
  },
  {
    name: "title / description",
    type: "string",
    description: "Optional heading and description shown in the header.",
  },
];
