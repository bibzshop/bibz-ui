import { Button } from "@/registry/base/ui/button";
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "@/registry/base/ui/button-group";
import { Archive, ChevronDown, Copy, Trash2 } from "@/registry/core/lib/icons";

export default function ButtonGroupDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <ButtonGroup>
        <Button variant="outline">
          <Archive /> Archive
        </Button>
        <Button variant="outline">
          <Copy /> Duplicate
        </Button>
        <Button variant="outline" size="icon" aria-label="Delete">
          <Trash2 />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button>Deploy</Button>
        <ButtonGroupSeparator />
        <Button size="icon" aria-label="Deploy options">
          <ChevronDown />
        </Button>
      </ButtonGroup>
    </div>
  );
}

export const variants = {
  "With text": () => (
    <ButtonGroup>
      <ButtonGroupText>https://</ButtonGroupText>
      <Button variant="outline">bibz.dev</Button>
    </ButtonGroup>
  ),
  Vertical: () => (
    <ButtonGroup orientation="vertical">
      <Button variant="outline">Top</Button>
      <Button variant="outline">Middle</Button>
      <Button variant="outline">Bottom</Button>
    </ButtonGroup>
  ),
};

export const props = [{ name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"' }];
