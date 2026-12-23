/** A markdown file of the repository, with the library's own message renderer. */
import { MessageResponse } from "@/registry/ai/ui/message";

export function Markdown({ text }: { text: string }) {
  // The page has its own title.
  return <MessageResponse className="mt-8 text-foreground">{text.replace(/^# .*\n+/, "")}</MessageResponse>;
}
