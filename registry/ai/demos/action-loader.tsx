import { ActionLoader, LOADER_ACTIONS } from "@/registry/ai/ui/action-loader";

export const layout = "center";

export default function ActionLoaderDemo() {
  return (
    <div className="flex flex-col gap-3 text-sm">
      {LOADER_ACTIONS.map((action) => (
        <ActionLoader key={action} action={action} label={action} />
      ))}
    </div>
  );
}
