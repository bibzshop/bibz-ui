import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@/registry/base/ui/input-group";
import { ArrowUp, Search } from "@/registry/core/lib/icons";

export default function InputGroupDemo() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      <InputGroup>
        <InputGroupInput placeholder="Search…" />
        <InputGroupAddon>
          <Search />
        </InputGroupAddon>
        <InputGroupAddon align="inline-end">12 results</InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput placeholder="example.com" />
      </InputGroup>
    </div>
  );
}

export const variants = {
  Textarea: () => (
    <InputGroup className="max-w-sm">
      <InputGroupTextarea placeholder="Ask anything…" />
      <InputGroupAddon align="block-end">
        <InputGroupText>Enter to send</InputGroupText>
        <InputGroupButton variant="default" size="icon-xs" className="ml-auto rounded-full" aria-label="Send">
          <ArrowUp />
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  ),
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  {
    name: "align",
    type: '"inline-start" | "inline-end" | "block-start" | "block-end"',
    default: '"inline-start"',
    description: "On InputGroupAddon.",
  },
];
