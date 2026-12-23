/**
 * Flow edge — a React Flow edge on the Bibz theme and motion system. Every
 * colour is a role or a palette tone, the smoothstep corner is the style's
 * own radius (square on Bitmap and Brutalist), and particles take the style's
 * trame (pixels on a `block` trame, dots elsewhere).
 *
 * `data` on a `type: "flow"` edge: `path` ("bezier" | "simplebezier" |
 * "smoothstep" | "step" | "straight"), `floating` (ends on the node borders),
 * `status` (tone), `dash`, `markerStart` / `markerEnd`, `gradient`, `pulse` /
 * `particles`, `current`, `direction`, `enter`, `label`, `editable` and
 * `deletable` (shown on hover or selection). Reduced motion keeps the tones
 * and drops the travel.
 *
 * Parts: FlowEdge, FlowEdgeLabel, FlowConnectionLine. `FlowRolesContext` and
 * `useFlowRolesProbe` carry the style's radius and trame from the canvas
 * (`Flow` provides them).
 */
"use client";

import {
  BaseEdge,
  type ConnectionLineComponentProps,
  ConnectionLineType,
  type Edge,
  EdgeLabelRenderer,
  type EdgeProps,
  getBezierPath,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type InternalNode,
  Position,
  useInternalNode,
  useReactFlow,
} from "@xyflow/react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { Pencil, X } from "@/registry/core/lib/icons";
import { parseLength, useMotionPreset } from "@/registry/core/lib/motion";
import { EFFECT_PATTERNS, type EffectPattern } from "@/registry/core/lib/roles";
import { cn } from "@/registry/core/lib/utils";

/* ── the style, read off the canvas ─────────────────────────────────────── */

export type FlowRoles = {
  /** `--shape-xl` in px: the smoothstep corner. */
  radius: number;
  /** The trame (`--fx-pattern-user`, else `--fx-pattern`). */
  trame: EffectPattern;
};

const DEFAULT_ROLES: FlowRoles = { radius: 12, trame: "dot" };

export const FlowRolesContext = React.createContext<FlowRoles>(DEFAULT_ROLES);

export function useFlowRoles(): FlowRoles {
  return React.useContext(FlowRolesContext);
}

function readFlowRoles(element: Element): FlowRoles {
  const styles = getComputedStyle(element);
  const rootSize = Number.parseFloat(getComputedStyle(element.ownerDocument.documentElement).fontSize) || 16;
  const radius = parseLength(styles.getPropertyValue("--shape-xl"), rootSize) ?? DEFAULT_ROLES.radius;
  let trame: EffectPattern = DEFAULT_ROLES.trame;
  for (const property of ["--fx-pattern-user", "--fx-pattern"]) {
    const value = styles.getPropertyValue(property).trim();
    if ((EFFECT_PATTERNS as readonly string[]).includes(value)) {
      trame = value as EffectPattern;
      break;
    }
  }
  return { radius, trame };
}

/** The roles as resolved on `ref`'s element, live across style, trame and scope changes. */
export function useFlowRolesProbe(ref: React.RefObject<Element | null>): FlowRoles {
  const [roles, setRoles] = React.useState<FlowRoles>(DEFAULT_ROLES);
  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = () =>
      setRoles((prev) => {
        const next = readFlowRoles(element);
        return next.radius === prev.radius && next.trame === prev.trame ? prev : next;
      });
    read();
    const root = element.ownerDocument.documentElement;
    // One observer per node (a second observe() replaces the first): the root's class and style, and
    // `data-skin` / `data-pattern` anywhere, since a preview tile wears its own style on any ancestor.
    const observer = new MutationObserver((records) => {
      if (
        records.some((r) => r.target === root || r.attributeName === "data-skin" || r.attributeName === "data-pattern")
      )
        read();
    });
    observer.observe(root, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class", "style", "data-skin", "data-pattern"],
    });
    return () => observer.disconnect();
  }, [ref]);
  return roles;
}

/* ── types ──────────────────────────────────────────────────────────────── */

export type FlowTone = "primary" | "success" | "warning" | "info" | "destructive" | "muted";
export type FlowEdgeStatus = "idle" | "active" | "success" | "warning" | "error" | "muted";
export type FlowEdgePathType = "bezier" | "simplebezier" | "smoothstep" | "step" | "straight";
export type FlowEdgeMarker = "none" | "arrow" | "arrow-open" | "dot" | "diamond" | "bar";
export type FlowEdgeDash = "solid" | "dashed" | "dotted";

export type FlowEdgeData = {
  label?: React.ReactNode;
  status?: FlowEdgeStatus;
  /** Path algorithm. Default `"bezier"`. */
  path?: FlowEdgePathType;
  /** Attach the ends to the node borders, facing each other, instead of to handles. */
  floating?: boolean;
  /** Stroke pattern. Default `"solid"`. */
  dash?: FlowEdgeDash;
  /** A tone-aware marker at the target end. */
  markerEnd?: FlowEdgeMarker;
  /** A tone-aware marker at the source end. */
  markerStart?: FlowEdgeMarker;
  /** Paint the stroke from one tone to another (`true`: primary → info). */
  gradient?: boolean | { from: FlowTone; to: FlowTone };
  /** Send a particle along the path. A settled edge (success, warning, error, muted) shows none: only what runs moves. */
  pulse?: boolean;
  /** How many particles travel the path at once (implies `pulse`). */
  particles?: number;
  /** Particle travel time in seconds. Defaults to `4 × --motion-duration-slower`. */
  pulseDuration?: number;
  /** Overlay a marching dashed current along the path. Default: on an active edge without particles. */
  current?: boolean;
  /** Direction of particles and current. Default `"forward"`. */
  direction?: "forward" | "reverse";
  /** Draw the edge in on mount (solid edges). */
  enter?: boolean;
  /** Entrance stagger index (used when `enter` is true). */
  index?: number;
  /** Show an inline button to remove the edge, on hover or selection. */
  deletable?: boolean;
  /** Custom delete handler; defaults to `deleteElements({ edges: [{ id }] })`. */
  onDelete?: (id: string) => void;
  /** Let the label be edited in place (click it, Enter to save, Escape to cancel). */
  editable?: boolean;
  /** Called with the new label; defaults to `updateEdgeData(id, { label })`. */
  onLabelChange?: (id: string, label: string) => void;
};

export type FlowEdgeType = Edge<FlowEdgeData, "flow">;

export const FLOW_TONE_VAR: Record<FlowTone, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  info: "var(--info)",
  destructive: "var(--destructive)",
  muted: "var(--line-strong)",
};

/* ── geometry ───────────────────────────────────────────────────────────── */

type Ends = {
  sourceX: number;
  sourceY: number;
  sourcePosition: Position;
  targetX: number;
  targetY: number;
  targetPosition: Position;
};

function computePath(type: FlowEdgePathType, ends: Ends, radius: number): [path: string, x: number, y: number] {
  switch (type) {
    case "smoothstep": {
      const [p, x, y] = getSmoothStepPath({ ...ends, borderRadius: radius });
      return [p, x, y];
    }
    case "step": {
      const [p, x, y] = getSmoothStepPath({ ...ends, borderRadius: 0 });
      return [p, x, y];
    }
    case "straight": {
      const [p, x, y] = getStraightPath(ends);
      return [p, x, y];
    }
    case "simplebezier": {
      const [p, x, y] = getSimpleBezierPath(ends);
      return [p, x, y];
    }
    default: {
      const [p, x, y] = getBezierPath(ends);
      return [p, x, y];
    }
  }
}

function centerOf(node: InternalNode) {
  const { x, y } = node.internals.positionAbsolute;
  return { x: x + (node.measured.width ?? 0) / 2, y: y + (node.measured.height ?? 0) / 2 };
}

/** Where the line between two node centres leaves `node`'s box. */
function borderPoint(node: InternalNode, toward: InternalNode) {
  const w = (node.measured.width ?? 0) / 2;
  const h = (node.measured.height ?? 0) / 2;
  const c = centerOf(node);
  const t = centerOf(toward);
  if (w === 0 || h === 0) return c;
  const dx = (t.x - c.x) / (2 * w);
  const dy = (t.y - c.y) / (2 * h);
  const u = dx - dy;
  const v = dx + dy;
  const a = 1 / (Math.abs(u) + Math.abs(v) || 1);
  return { x: w * (a * u + a * v) + c.x, y: h * (-a * u + a * v) + c.y };
}

function sideOf(node: InternalNode, point: { x: number; y: number }): Position {
  const { x, y } = node.internals.positionAbsolute;
  const w = node.measured.width ?? 0;
  if (point.x <= x + 1) return Position.Left;
  if (point.x >= x + w - 1) return Position.Right;
  if (point.y <= y + 1) return Position.Top;
  return Position.Bottom;
}

function floatingEnds(source: InternalNode, target: InternalNode): Ends {
  const s = borderPoint(source, target);
  const t = borderPoint(target, source);
  return {
    sourceX: s.x,
    sourceY: s.y,
    sourcePosition: sideOf(source, s),
    targetX: t.x,
    targetY: t.y,
    targetPosition: sideOf(target, t),
  };
}

/* ── markers ────────────────────────────────────────────────────────────── */

const MARKER_SHAPE: Record<Exclude<FlowEdgeMarker, "none">, React.ReactNode> = {
  arrow: <path d="M-7,-4 L0,0 L-7,4 Z" />,
  "arrow-open": <path d="M-7,-4 L0,0 L-7,4" />,
  dot: <circle cx="-3.5" cy="0" r="3.5" />,
  diamond: <path d="M-9,0 L-4.5,-3.5 L0,0 L-4.5,3.5 Z" />,
  bar: <path d="M-1,-5 L-1,5" />,
};

function EdgeMarker({ id, kind, tone }: { id: string; kind: Exclude<FlowEdgeMarker, "none">; tone?: string }) {
  return (
    <marker
      id={id}
      className="flow-edge-marker"
      data-kind={kind}
      viewBox="-10 -6 12 12"
      refX="0"
      refY="0"
      markerWidth="12"
      markerHeight="12"
      markerUnits="userSpaceOnUse"
      orient="auto-start-reverse"
      style={tone ? ({ "--flow-edge-tone": tone } as React.CSSProperties) : undefined}
    >
      {MARKER_SHAPE[kind]}
    </marker>
  );
}

/* ── label ──────────────────────────────────────────────────────────────── */

export interface FlowEdgeLabelProps extends React.ComponentProps<"div"> {
  x: number;
  y: number;
}

/** A floating chip pinned to coordinates along an edge, on the style's badge shape. */
function FlowEdgeLabel({ x, y, className, style, children, ...props }: FlowEdgeLabelProps) {
  return (
    <EdgeLabelRenderer>
      <div
        data-slot="flow-edge-label"
        className={cn(
          "nodrag nopan pointer-events-auto absolute inline-flex items-center gap-1 rounded-(--badge-radius) border bg-popover px-2 py-0.5 text-2xs font-medium text-foreground shadow-(--badge-shadow) surface-overlay",
          "transition-[border-color,box-shadow,color] duration-fast ease-standard",
          className,
        )}
        style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, ...style }}
        {...props}
      >
        {children}
      </div>
    </EdgeLabelRenderer>
  );
}

const LABEL_TONE: Record<FlowEdgeStatus, string> = {
  idle: "",
  active: "border-primary/40 text-(--primary-ink)",
  success: "border-success/40 text-(--success-ink)",
  warning: "border-warning/50 text-(--warning-ink)",
  error: "border-destructive/40 text-(--destructive-ink)",
  muted: "text-muted-foreground",
};

function EditableLabel({
  value,
  onCommit,
  onEditingChange,
}: {
  value: string;
  onCommit: (next: string) => void;
  onEditingChange: (editing: boolean) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const input = React.useRef<HTMLInputElement>(null);
  /* Set once Enter or Escape has closed the field, so the blur that follows commits nothing. */
  const closing = React.useRef(false);

  React.useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  const close = (save: boolean) => {
    if (closing.current) return;
    closing.current = true;
    if (save && draft.trim() !== value) onCommit(draft.trim());
    setEditing(false);
    onEditingChange(false);
  };

  if (editing) {
    return (
      <input
        ref={input}
        aria-label="Edge label"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => close(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter") close(true);
          if (e.key === "Escape") close(false);
          e.stopPropagation();
        }}
        className="nodrag nopan min-w-8 bg-transparent text-foreground outline-none field-sizing-content"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        closing.current = false;
        setDraft(value);
        setEditing(true);
        onEditingChange(true);
      }}
      className="inline-flex items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      aria-label={value ? `Edit label: ${value}` : "Add a label"}
    >
      {value || <span className="text-muted-foreground">Label</span>}
      <Pencil aria-hidden className="size-2.5 opacity-50" />
    </button>
  );
}

/* ── the edge ───────────────────────────────────────────────────────────── */

type BodyProps = EdgeProps<FlowEdgeType> & Ends;

function FlowEdgeBody({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerStart,
  markerEnd,
  style,
  selected,
  animated,
  data,
}: BodyProps) {
  const m = useMotionPreset();
  const roles = useFlowRoles();
  const { deleteElements, updateEdgeData } = useReactFlow();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [hovered, setHovered] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const leave = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  React.useEffect(() => () => clearTimeout(leave.current), []);

  const status = data?.status ?? "idle";
  const dash = data?.dash ?? "solid";
  const direction = data?.direction ?? "forward";
  const flowing = status === "idle" || status === "active";
  const particles = flowing ? (data?.particles ?? (data?.pulse ? 1 : 0)) : 0;
  // One sign of movement at a time: with particles on the way, the wire itself stands still.
  const showCurrent = flowing && (data?.current ?? (status === "active" && !animated && particles === 0));
  const duration = data?.pulseDuration ?? Math.max(0.8, m.duration.slower * 4);
  const enter = Boolean(data?.enter) && dash === "solid";
  const gradient: { from: FlowTone; to: FlowTone } | undefined =
    data?.gradient === true ? { from: "primary", to: "info" } : data?.gradient || undefined;

  const ends = { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition };
  const [edgePath, labelX, labelY] = computePath(data?.path ?? "bezier", ends, roles.radius);

  const markerId = (end: "start" | "end") => `flow-edge-${uid}-${end}`;
  const startKind = data?.markerStart && data.markerStart !== "none" ? data.markerStart : undefined;
  const endKind = data?.markerEnd && data.markerEnd !== "none" ? data.markerEnd : undefined;
  const gradientId = `flow-edge-${uid}-gradient`;

  const hover = (on: boolean) => {
    clearTimeout(leave.current);
    if (on) setHovered(true);
    else leave.current = setTimeout(() => setHovered(false), 160);
  };

  const remove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data?.onDelete) data.onDelete(id);
    else void deleteElements({ edges: [{ id }] });
  };

  const commitLabel = (label: string) => {
    if (data?.onLabelChange) data.onLabelChange(id, label);
    else updateEdgeData(id, { label });
  };

  const showDelete = Boolean(data?.deletable && (selected || hovered) && !editing);
  const editable = Boolean(data?.editable);
  const hasLabel = data?.label !== undefined && data.label !== "";
  const showLabel = hasLabel || showDelete || (editable && (selected || hovered || editing));
  const keyPoints = direction === "reverse" ? "1;0" : "0;1";

  return (
    <>
      <g
        className="flow-edge-root"
        data-status={status}
        data-dash={dash}
        data-current={showCurrent || undefined}
        onMouseEnter={() => hover(true)}
        onMouseLeave={() => hover(false)}
      >
        {startKind || endKind || gradient ? (
          <defs>
            {startKind ? (
              <EdgeMarker
                id={markerId("start")}
                kind={startKind}
                tone={gradient ? FLOW_TONE_VAR[gradient.from] : undefined}
              />
            ) : null}
            {endKind ? (
              <EdgeMarker
                id={markerId("end")}
                kind={endKind}
                tone={gradient ? FLOW_TONE_VAR[gradient.to] : undefined}
              />
            ) : null}
            {gradient ? (
              <linearGradient
                id={gradientId}
                gradientUnits="userSpaceOnUse"
                x1={sourceX}
                y1={sourceY}
                x2={targetX}
                y2={targetY}
              >
                <stop offset="0" style={{ stopColor: FLOW_TONE_VAR[gradient.from] }} />
                <stop offset="1" style={{ stopColor: FLOW_TONE_VAR[gradient.to] }} />
              </linearGradient>
            ) : null}
          </defs>
        ) : null}

        <BaseEdge
          id={id}
          path={edgePath}
          markerStart={startKind ? `url(#${markerId("start")})` : markerStart}
          markerEnd={endKind ? `url(#${markerId("end")})` : markerEnd}
          pathLength={enter ? 1 : undefined}
          className="flow-edge"
          data-status={status}
          data-enter={enter ? "" : undefined}
          style={
            {
              ...style,
              ...(gradient ? { stroke: `url(#${gradientId})` } : {}),
              ...(data?.index !== undefined ? { "--stagger": data.index } : {}),
            } as React.CSSProperties
          }
        />

        {showCurrent ? <path d={edgePath} className="flow-edge-current" data-direction={direction} /> : null}

        {particles > 0 && !m.reduced ? (
          <g aria-hidden className="flow-edge-particles">
            {Array.from({ length: particles }, (_, i) => (
              <g key={i}>
                {roles.trame === "block" ? (
                  <rect x="-3" y="-3" width="6" height="6" className="flow-edge-pulse" />
                ) : (
                  <>
                    <circle r="7" className="flow-edge-pulse-halo" />
                    <circle r="3.25" className="flow-edge-pulse" />
                  </>
                )}
                <animateMotion
                  dur={`${duration}s`}
                  begin={`${(-duration * i) / particles}s`}
                  repeatCount="indefinite"
                  path={edgePath}
                  keyPoints={keyPoints}
                  keyTimes="0;1"
                  calcMode="linear"
                />
              </g>
            ))}
          </g>
        ) : null}
      </g>

      {showLabel ? (
        <FlowEdgeLabel
          x={labelX}
          y={labelY}
          data-status={status}
          onMouseEnter={() => hover(true)}
          onMouseLeave={() => hover(false)}
          className={cn(LABEL_TONE[status], (selected || editing) && "border-primary ring-2 ring-ring/25")}
        >
          {editable ? (
            <EditableLabel
              value={typeof data?.label === "string" ? data.label : ""}
              onCommit={commitLabel}
              onEditingChange={setEditing}
            />
          ) : hasLabel ? (
            <span>{data?.label}</span>
          ) : null}
          <AnimatePresence initial={false}>
            {showDelete ? (
              <motion.button
                type="button"
                aria-label="Remove connection"
                onClick={remove}
                variants={m.variants.pop}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="grid size-4 place-items-center rounded-(--badge-radius) text-muted-foreground press transition-colors outline-none hover:bg-destructive/15 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-3"
              >
                <X aria-hidden />
              </motion.button>
            ) : null}
          </AnimatePresence>
        </FlowEdgeLabel>
      ) : null}
    </>
  );
}

function FloatingFlowEdge(props: EdgeProps<FlowEdgeType>) {
  const source = useInternalNode(props.source);
  const target = useInternalNode(props.target);
  if (!source || !target) return null;
  return <FlowEdgeBody {...props} {...floatingEnds(source, target)} />;
}

function FlowEdge(props: EdgeProps<FlowEdgeType>) {
  return props.data?.floating ? <FloatingFlowEdge {...props} /> : <FlowEdgeBody {...props} />;
}

/* ── connection line ────────────────────────────────────────────────────── */

const CONNECTION_PATH: Partial<Record<ConnectionLineType, FlowEdgePathType>> = {
  [ConnectionLineType.Straight]: "straight",
  [ConnectionLineType.Step]: "step",
  [ConnectionLineType.SmoothStep]: "smoothstep",
  [ConnectionLineType.SimpleBezier]: "simplebezier",
};

/** Animated connection preview drawn while dragging from a handle. */
function FlowConnectionLine({
  fromX,
  fromY,
  fromPosition,
  toX,
  toY,
  toPosition,
  connectionLineType,
  connectionLineStyle,
  connectionStatus,
}: ConnectionLineComponentProps) {
  const roles = useFlowRoles();
  const [path] = computePath(
    CONNECTION_PATH[connectionLineType] ?? "bezier",
    {
      sourceX: fromX,
      sourceY: fromY,
      sourcePosition: fromPosition,
      targetX: toX,
      targetY: toY,
      targetPosition: toPosition,
    },
    roles.radius,
  );

  const tone =
    connectionStatus === "valid"
      ? "var(--success)"
      : connectionStatus === "invalid"
        ? "var(--destructive)"
        : "var(--primary)";

  return (
    <g data-slot="flow-connection-line">
      <path
        d={path}
        fill="none"
        stroke={tone}
        strokeLinecap="round"
        className="react-flow__connection-path [stroke-width:calc(var(--flow-line)+0.5px)]"
        style={connectionLineStyle}
      />
      <circle cx={toX} cy={toY} r={7} fill={tone} opacity={0.2} />
      <circle cx={toX} cy={toY} r={3.5} fill="var(--surface-raised)" stroke={tone} strokeWidth={2} />
    </g>
  );
}

export { FlowConnectionLine, FlowEdge, FlowEdgeLabel };
