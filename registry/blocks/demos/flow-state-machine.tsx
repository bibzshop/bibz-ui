import "@/registry/flow/ui/flow/flow.css";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { FlowStateMachine } from "@/registry/blocks/ui/flow-state-machine";

export const layout = "padded";

export default function FlowStateMachineDemo() {
  const phone = useIsMobile();
  return <FlowStateMachine key={phone ? "tb" : "lr"} direction={phone ? "TB" : "LR"} />;
}
