import { Badge } from "@/registry/base/ui/badge";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "@/registry/base/ui/description-list";

const ORDER = [
  ["Customer", "Ada Lovelace"],
  ["Email", "ada@example.com"],
  ["Plan", "Team, billed yearly"],
  ["Created", "March 4, 2026"],
] as const;

export default function DescriptionListDemo() {
  return (
    <DescriptionList divided className="w-full max-w-lg">
      {ORDER.map(([term, value]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionDetails>{value}</DescriptionDetails>
        </DescriptionItem>
      ))}
      <DescriptionItem>
        <DescriptionTerm>Status</DescriptionTerm>
        <DescriptionDetails>
          <Badge variant="secondary">Active</Badge>
        </DescriptionDetails>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>API key</DescriptionTerm>
        <DescriptionDetails copyable className="font-mono text-xs">
          sk_live_51HxQ2eK9vT7
        </DescriptionDetails>
      </DescriptionItem>
    </DescriptionList>
  );
}

const SERVER = [
  ["Region", "eu-west-3"],
  ["Instance", "c7g.large"],
  ["vCPU", "2"],
  ["Memory", "4 GiB"],
  ["Disk", "80 GB SSD"],
  ["Uptime", "41 days"],
] as const;

export const variants = {
  Vertical: () => (
    <DescriptionList layout="vertical" className="w-full max-w-xs">
      {ORDER.map(([term, value]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionDetails>{value}</DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  ),
  Grid: () => (
    <DescriptionList layout="grid" columns={3} className="w-full max-w-2xl">
      {SERVER.map(([term, value]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionDetails>{value}</DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  ),
  "Grid, divided": () => (
    <DescriptionList layout="grid" divided size="sm" className="w-full max-w-lg">
      {SERVER.map(([term, value]) => (
        <DescriptionItem key={term}>
          <DescriptionTerm>{term}</DescriptionTerm>
          <DescriptionDetails copyable>{value}</DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  ),
};

export const props = [
  { name: "layout", type: '"horizontal" | "vertical" | "grid"', default: '"horizontal"' },
  { name: "columns", type: "2 | 3 | 4", default: "2", description: "Columns of the grid layout." },
  { name: "divided", type: "boolean", default: "false", description: "Lines between the pairs." },
  { name: "size", type: '"default" | "sm"', default: '"default"' },
  { name: "copyable", type: "boolean", default: "false", description: "On DescriptionDetails: a copy button." },
  { name: "copyValue", type: "string", description: "On DescriptionDetails: what to copy, else its text." },
];
