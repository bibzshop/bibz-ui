"use client";

/**
 * Editable — text that turns into a field in place: click or Enter on the
 * preview to edit, Enter or blur to confirm, Escape to cancel.
 *
 * Props: `value` / `defaultValue` / `onValueChange` (called on confirm),
 * `editing` / `defaultEditing` / `onEditingChange`, `onCancel`, `placeholder`,
 * `submitOnBlur` (default true), `disabled`, `label` (accessible name of the
 * preview and the field).
 *
 * Parts: Editable, EditablePreview (`asChild`), EditableInput (`asChild`, e.g.
 * a `Textarea`: then Enter adds a line and Mod+Enter confirms),
 * EditableTrigger, EditableControls, EditableSubmit, EditableCancel.
 * Without children it renders the preview and the input.
 *
 *   <Editable label="Title" value={title} onValueChange={rename}>
 *     <EditablePreview /> <EditableInput /> <EditableTrigger />
 *     <EditableControls><EditableSubmit /><EditableCancel /></EditableControls>
 *   </Editable>
 */
import * as React from "react";
import { useControllableState } from "@/registry/base/hooks/use-controllable-state";

import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Check, Pencil, X } from "@/registry/core/lib/icons";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

interface EditableContextValue {
  value: string;
  draft: string;
  setDraft(draft: string): void;
  editing: boolean;
  edit(): void;
  submit(): void;
  cancel(): void;
  placeholder: string;
  submitOnBlur: boolean;
  disabled: boolean;
  effect?: EffectProp;
  label?: string;
  root: React.RefObject<HTMLDivElement | null>;
  preview: React.RefObject<HTMLElement | null>;
}

const EditableContext = React.createContext<EditableContextValue | null>(null);

function useEditable() {
  const context = React.useContext(EditableContext);
  if (!context) throw new Error("Editable parts must be inside <Editable>.");
  return context;
}

export interface EditableProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?(editing: boolean): void;
  onCancel?(): void;
  placeholder?: string;
  submitOnBlur?: boolean;
  disabled?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  label?: string;
}

function Editable({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  onCancel,
  placeholder = "Click to edit",
  submitOnBlur = true,
  disabled = false,
  effect,
  label,
  className,
  children,
  ...props
}: EditableProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [editing, setEditing] = useControllableState({
    value: editingProp,
    defaultValue: defaultEditing,
    onChange: onEditingChange,
  });
  const [draft, setDraft] = React.useState(value);
  const root = React.useRef<HTMLDivElement>(null);
  const preview = React.useRef<HTMLElement>(null);

  const stop = () => {
    setEditing(false);
    // Back to the preview, so keyboard users keep their place.
    requestAnimationFrame(() => preview.current?.focus());
  };
  const context: EditableContextValue = {
    value,
    draft,
    setDraft,
    editing,
    edit: () => {
      if (disabled) return;
      setDraft(value);
      setEditing(true);
    },
    submit: () => {
      if (!editing) return;
      setValue(draft);
      stop();
    },
    cancel: () => {
      setDraft(value);
      onCancel?.();
      stop();
    },
    placeholder,
    submitOnBlur,
    disabled,
    effect,
    label,
    root,
    preview,
  };

  return (
    <EditableContext.Provider value={context}>
      <div
        ref={root}
        data-slot="editable"
        data-editing={editing || undefined}
        data-disabled={disabled || undefined}
        className={cn("group/editable flex min-w-0 items-center gap-1", className)}
        {...props}
      >
        {children ?? (
          <>
            <EditablePreview />
            <EditableInput />
          </>
        )}
      </div>
    </EditableContext.Provider>
  );
}

function EditablePreview({
  asChild = false,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const { value, placeholder, editing, edit, disabled, effect, label, preview } = useEditable();
  if (editing) return null;
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={preview as React.Ref<HTMLButtonElement>}
      type={asChild ? undefined : "button"}
      data-slot="editable-preview"
      data-empty={value === "" || undefined}
      aria-label={label ? `${label}, ${value || placeholder}` : undefined}
      disabled={disabled}
      onClick={edit}
      {...effectProps(effect)}
      className={cn(
        "flex h-9 min-w-0 flex-1 cursor-text items-center rounded-(--field-radius) border border-transparent px-3 text-start text-base transition-[background-color,border-color,box-shadow] duration-fast ease-standard outline-none hover:bg-accent/60 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[empty]:text-muted-foreground md:text-sm",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {children ?? <span className="truncate">{value || placeholder}</span>}
    </Comp>
  );
}

function EditableInput({
  asChild = false,
  className,
  ...props
}: React.ComponentProps<"input"> & { asChild?: boolean }) {
  const { draft, setDraft, editing, submit, cancel, submitOnBlur, effect, label, root } = useEditable();
  const focusOnMount = React.useCallback((node: HTMLInputElement | null) => node?.focus(), []);
  if (!editing) return null;
  const Comp: React.ElementType = asChild ? Slot : Input;
  return (
    <Comp
      data-slot="editable-input"
      ref={focusOnMount}
      aria-label={label}
      {...(!asChild ? { effect } : {})}
      value={draft}
      onFocus={(event: React.FocusEvent<HTMLInputElement>) => event.currentTarget.select()}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)}
      onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
        const multiline = event.currentTarget.tagName === "TEXTAREA";
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        } else if (event.key === "Enter" && (!multiline || event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          submit();
        }
      }}
      onBlur={(event: React.FocusEvent<HTMLInputElement>) => {
        // Moving to the editable's own buttons is not leaving it.
        if (root.current?.contains(event.relatedTarget as Node | null)) return;
        if (submitOnBlur) submit();
        else cancel();
      }}
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  );
}

/** A pencil button that starts editing; hidden while editing. */
function EditableTrigger({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const { editing, edit, disabled, label } = useEditable();
  if (editing) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label ? `Edit ${label}` : "Edit"}
      disabled={disabled}
      onClick={edit}
      className={cn("text-muted-foreground group-hover/editable:text-foreground", className)}
      {...props}
    >
      {children ?? <Pencil aria-hidden />}
    </Button>
  );
}

/** The confirm and cancel buttons' row; shown while editing. */
function EditableControls({ className, ...props }: React.ComponentProps<"div">) {
  const { editing } = useEditable();
  if (!editing) return null;
  return <div data-slot="editable-controls" className={cn("flex shrink-0 items-center gap-1", className)} {...props} />;
}

function EditableSubmit({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const { submit } = useEditable();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Save"
      // Keeps the focus in the field, so its blur does not confirm first.
      onPointerDown={(event) => event.preventDefault()}
      onClick={submit}
      className={className}
      {...props}
    >
      {children ?? <Check aria-hidden />}
    </Button>
  );
}

function EditableCancel({ className, children, ...props }: React.ComponentProps<typeof Button>) {
  const { cancel } = useEditable();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label="Cancel"
      // Keeps the focus in the field, so its blur does not confirm first.
      onPointerDown={(event) => event.preventDefault()}
      onClick={cancel}
      className={className}
      {...props}
    >
      {children ?? <X aria-hidden />}
    </Button>
  );
}

export {
  Editable,
  EditableCancel,
  EditableControls,
  EditableInput,
  EditablePreview,
  EditableSubmit,
  EditableTrigger,
  useEditable,
};
