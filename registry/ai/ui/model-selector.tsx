"use client";

/**
 * Model selector — a dropdown to pick the model a conversation runs on: name,
 * provider id and context size per row, an optional "default" row that clears the
 * choice. Props: `models`, `selectedModelId`, `onSelectModel(id | undefined)`,
 * `defaultOption` (label + description, or `false`), `compact`, `iconOnly`, `labels`.
 */
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Check, ChevronDown, Sparkles } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";

export interface ModelOption {
  readonly id: string;
  readonly name: string;
  /** Shown muted under the name: the provider's model id, a price… */
  readonly description?: string | undefined;
  readonly contextTokens?: number | null | undefined;
}

export interface ModelSelectorLabels {
  readonly trigger: string;
  readonly heading: string;
  readonly available: (count: number) => string;
  readonly active: string;
}

const defaultLabels: ModelSelectorLabels = {
  trigger: "Choose a model",
  heading: "Models",
  available: (n) => `${n} available`,
  active: "Active",
};

export interface ModelSelectorProps {
  readonly models?: readonly ModelOption[] | undefined;
  /** Undefined = no choice; the default row is the active one. */
  readonly selectedModelId?: string | undefined;
  /** `undefined` clears the choice (the default row). */
  readonly onSelectModel?: ((modelId: string | undefined) => void) | undefined;
  /** The row that clears the choice; `false` hides it. */
  readonly defaultOption?: { readonly label: string; readonly description?: string } | false | undefined;
  readonly labels?: Partial<ModelSelectorLabels> | undefined;
  readonly disabled?: boolean | undefined;
  readonly className?: string | undefined;
  readonly compact?: boolean | undefined;
  readonly iconOnly?: boolean | undefined;
}

function formatContext(tokens: number | null | undefined): string | null {
  if (!tokens) return null;
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M ctx`;
  if (tokens >= 1000) return `${Math.round(tokens / 1000)}k ctx`;
  return `${tokens} ctx`;
}

export function ModelSelector({
  models = [],
  selectedModelId,
  onSelectModel,
  defaultOption = { label: "Default model", description: "The one the assistant normally uses" },
  labels,
  disabled = false,
  className,
  compact = false,
  iconOnly = false,
}: ModelSelectorProps) {
  const l = { ...defaultLabels, ...labels };
  // No `?? models[0]` fallback: with no choice the default model runs, which is
  // not necessarily the list's first row — labelling that row "Active" would
  // report a model the turn never used.
  const currentModel = models.find((m) => m.id === selectedModelId);

  if (models.length === 0) {
    return null;
  }

  const currentName = currentModel?.name ?? (defaultOption ? defaultOption.label : l.trigger);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {iconOnly ? (
          <Button
            variant="ghost"
            size="icon"
            disabled={disabled}
            className={cn(
              "size-8 text-muted-foreground hover:text-foreground",
              selectedModelId && "text-primary hover:text-primary",
              className,
            )}
            title={currentName}
            aria-label={l.trigger}
          >
            <Sparkles className={cn("size-4", selectedModelId && "text-primary")} />
          </Button>
        ) : (
          <Button
            variant="outline"
            size={compact ? "xs" : "sm"}
            disabled={disabled}
            className={cn(
              "h-8 gap-1.5 bg-background/80 font-medium text-xs transition-all hover:bg-muted/80",
              compact ? "px-2" : "px-3",
              className,
            )}
            aria-label={l.trigger}
          >
            <Sparkles className="size-3.5 shrink-0 text-primary" />
            <span className="max-w-[130px] truncate sm:max-w-[180px]">{currentName}</span>
            {currentModel?.contextTokens ? (
              <Badge variant="secondary" className="hidden h-4 px-1.5 py-0 font-normal text-[10px] md:inline-flex">
                {formatContext(currentModel.contextTokens)}
              </Badge>
            ) : null}
            <ChevronDown className="ml-0.5 size-3.5 shrink-0 text-muted-foreground opacity-60" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 border bg-popover/95 p-1.5 shadow-xl">
        <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5 font-semibold text-muted-foreground text-xs">
          <span>{l.heading}</span>
          <span className="font-normal text-[10px]">{l.available(models.length)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {defaultOption ? (
          <>
            <DropdownMenuItem
              onClick={() => onSelectModel?.(undefined)}
              className={cn(
                "flex cursor-pointer items-start justify-between gap-2 rounded-md px-2.5 py-2 transition-colors",
                currentModel === undefined ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted/60",
              )}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-medium text-xs">{defaultOption.label}</span>
                {defaultOption.description ? (
                  <span className="truncate text-[10px] text-muted-foreground">{defaultOption.description}</span>
                ) : null}
              </div>
              {currentModel === undefined ? <Check className="mt-0.5 size-4 shrink-0 text-primary" /> : null}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <div className="max-h-[300px] space-y-0.5 overflow-y-auto py-1">
          {models.map((model) => {
            const isSelected = model.id === currentModel?.id;
            return (
              <DropdownMenuItem
                key={model.id}
                onClick={() => onSelectModel?.(model.id)}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-2 rounded-md px-2.5 py-2 transition-colors",
                  isSelected ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted/60",
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-medium text-xs">{model.name}</span>
                    {isSelected && (
                      <Badge variant="default" className="h-3.5 px-1 py-0 font-normal text-[9px]">
                        {l.active}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 truncate text-[10px] text-muted-foreground">
                    {model.description ? <span className="truncate">{model.description}</span> : null}
                    {model.description && model.contextTokens ? <span>·</span> : null}
                    {model.contextTokens ? <span>{formatContext(model.contextTokens)}</span> : null}
                  </div>
                </div>
                {isSelected ? <Check className="mt-0.5 size-4 shrink-0 text-primary" /> : null}
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
