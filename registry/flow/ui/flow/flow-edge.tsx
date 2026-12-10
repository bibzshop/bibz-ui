/**
 * Flow edge — a React Flow edge on the Bibz theme and motion system. Supports
 * bezier/smoothstep/step/straight routing, status tones, a marching dashed
 * current, an SVG particle pulse riding the path, a draw-in entrance, a
 * floating label pill and an optional inline delete action.
 *
 * Parts: FlowEdge, FlowEdgeLabel, FlowConnectionLine.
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
  type Position,
  useReactFlow,
} from "@xyflow/react";
import { AnimatePresence, motion } from "motion/react";
import type * as React from "react";

import { X } from "@/registry/core/lib/icons";
import { useMotionPreset } from "@/registry/core/lib/motion";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type FlowEdgeStatus = "idle" | "active" | "success" | "error" | "muted";
export type FlowEdgePathType = "bezier" | "smoothstep" | "step" | "straight";

export type FlowEdgeData = {
  label?: React.ReactNode;
  status?: FlowEdgeStatus;
  /** Path algorithm. Default `"bezier"`. */
  path?: FlowEdgePathType;
  /** Send a glowing particle along the path. */
  pulse?: boolean;
  /** Pulse travel time in seconds. Defaults to `4 × --motion-duration-slower`. */
  pulseDuration?: number;
  /** Overlay a marching dashed current along the path. */
  current?: boolean;
  /** Direction of both pulse and current. Default `"forward"`. */
  direction?: "forward" | "reverse";
  /** Draw the edge in on mount. */
  enter?: boolean;
  /** Entrance stagger index (used when `enter` is true). */
  index?: number;
  /** Show an inline button to remove the edge when selected. */
  deletable?: boolean;
  /** Custom delete handler; defaults to `deleteElements({ edges: [{ id }] })`. */
  onDelete?: (id: string) => void;
};

export type FlowEdgeType = Edge<FlowEdgeData, "flow">;

function computePath({
  type,
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
}: {
  type: FlowEdgePathType;
  sourceX: number;
  sourceY: number;
  sourcePosition: Position;
  targetX: number;
  targetY: number;
  targetPosition: Position;
}): [path: string, labelX: number, labelY: number] {
  switch (type) {
    case "smoothstep": {
      const [p, lx, ly] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 12,
      });
      return [p, lx, ly];
    }
    case "step": {
      const [p, lx, ly] = getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 0,
      });
      return [p, lx, ly];
    }
    case "straight": {
      const [p, lx, ly] = getStraightPath({ sourceX, sourceY, targetX, targetY });
      return [p, lx, ly];
    }
    default: {
      const [p, lx, ly] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
      return [p, lx, ly];
    }
  }
}

export interface FlowEdgeLabelProps extends React.ComponentProps<"div"> {
  x: number;
  y: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

/** A floating surface pinned to coordinates along an edge. */
function FlowEdgeLabel({ x, y, effect, className, style, children, ...props }: FlowEdgeLabelProps) {
  return (
    <EdgeLabelRenderer>
      <div
        data-slot="flow-edge-label"
        data-fx-surface=""
        {...effectProps(effect)}
        className={cn(
          "nodrag nopan pointer-events-auto absolute inline-flex items-center gap-1 rounded-pill border bg-surface-floating px-2 py-0.5 text-[0.6875rem] font-medium text-foreground shadow-xs surface-floating",
          "transition-[border-color,box-shadow,color] duration-fast ease-standard",
          effectClass(effect),
          className,
        )}
        style={{
          transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    </EdgeLabelRenderer>
  );
}

const LABEL_TONE: Record<FlowEdgeStatus, string> = {
  idle: "",
  active: "border-primary/40 text-primary",
  success: "border-success/40 text-success",
  error: "border-destructive/40 text-destructive",
  muted: "opacity-55",
};

function FlowEdge({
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
}: EdgeProps<FlowEdgeType>) {
  const m = useMotionPreset();
  const { deleteElements } = useReactFlow();
  const status = data?.status ?? "idle";
  const pathType = data?.path ?? "bezier";
  const direction = data?.direction ?? "forward";
  const showCurrent = data?.current ?? (status === "active" && !animated);
  const showPulse = data?.pulse ?? false;
  const duration = data?.pulseDuration ?? Math.max(0.8, m.duration.slower * 4);

  const [edgePath, labelX, labelY] = computePath({
    type: pathType,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data?.onDelete) {
      data.onDelete(id);
    } else {
      void deleteElements({ edges: [{ id }] });
    }
  };

  const showDelete = Boolean(data?.deletable && selected);
  const showLabel = data?.label !== undefined || showDelete;
  const keyPoints = direction === "reverse" ? "1;0" : "0;1";

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerStart={markerStart}
        markerEnd={markerEnd}
        pathLength={data?.enter ? 1 : undefined}
        style={
          {
            ...style,
            ...(data?.index !== undefined ? { "--stagger": data.index } : {}),
          } as React.CSSProperties
        }
        className="flow-edge"
        data-status={status}
        data-enter={data?.enter ? "" : undefined}
      />

      {showCurrent ? (
        <path
          d={edgePath}
          className="flow-edge-current"
          data-status={status}
          data-direction={direction}
          style={
            status === "success"
              ? ({ "--flow-edge-tone": "var(--success)" } as React.CSSProperties)
              : status === "error"
                ? ({ "--flow-edge-tone": "var(--destructive)" } as React.CSSProperties)
                : undefined
          }
        />
      ) : null}

      {showPulse && !m.reduced ? (
        <g
          aria-hidden
          style={
            status === "success"
              ? ({ "--flow-edge-tone": "var(--success)" } as React.CSSProperties)
              : status === "error"
                ? ({ "--flow-edge-tone": "var(--destructive)" } as React.CSSProperties)
                : undefined
          }
        >
          <circle r="7" className="flow-edge-pulse-halo">
            <animateMotion
              dur={`${duration}s`}
              repeatCount="indefinite"
              path={edgePath}
              keyPoints={keyPoints}
              keyTimes="0;1"
              calcMode="linear"
            />
          </circle>
          <circle r="3.25" className="flow-edge-pulse">
            <animateMotion
              dur={`${duration}s`}
              repeatCount="indefinite"
              path={edgePath}
              keyPoints={keyPoints}
              keyTimes="0;1"
              calcMode="linear"
            />
          </circle>
        </g>
      ) : null}

      {showLabel ? (
        <FlowEdgeLabel
          x={labelX}
          y={labelY}
          className={cn(LABEL_TONE[status], selected && "border-primary ring-2 ring-ring/25")}
        >
          {data?.label ? <span>{data.label}</span> : null}
          <AnimatePresence initial={false}>
            {showDelete ? (
              <motion.button
                type="button"
                aria-label="Remove connection"
                onClick={handleDelete}
                variants={m.variants.pop}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="grid size-4 place-items-center rounded-full text-muted-foreground press transition-colors hover:bg-destructive/15 hover:text-destructive [&_svg]:size-3"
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
  let path = "";
  switch (connectionLineType) {
    case ConnectionLineType.Straight:
      [path] = getStraightPath({ sourceX: fromX, sourceY: fromY, targetX: toX, targetY: toY });
      break;
    case ConnectionLineType.Step:
      [path] = getSmoothStepPath({
        sourceX: fromX,
        sourceY: fromY,
        sourcePosition: fromPosition,
        targetX: toX,
        targetY: toY,
        targetPosition: toPosition,
        borderRadius: 0,
      });
      break;
    case ConnectionLineType.SmoothStep:
      [path] = getSmoothStepPath({
        sourceX: fromX,
        sourceY: fromY,
        sourcePosition: fromPosition,
        targetX: toX,
        targetY: toY,
        targetPosition: toPosition,
        borderRadius: 12,
      });
      break;
    case ConnectionLineType.SimpleBezier:
      [path] = getSimpleBezierPath({
        sourceX: fromX,
        sourceY: fromY,
        sourcePosition: fromPosition,
        targetX: toX,
        targetY: toY,
        targetPosition: toPosition,
      });
      break;
    default:
      [path] = getBezierPath({
        sourceX: fromX,
        sourceY: fromY,
        sourcePosition: fromPosition,
        targetX: toX,
        targetY: toY,
        targetPosition: toPosition,
      });
      break;
  }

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
        strokeWidth={2}
        strokeLinecap="round"
        className="react-flow__connection-path"
        style={connectionLineStyle}
      />
      <circle cx={toX} cy={toY} r={7} fill={tone} opacity={0.2} />
      <circle cx={toX} cy={toY} r={3.5} fill="var(--surface-raised)" stroke={tone} strokeWidth={2} />
    </g>
  );
}

export { FlowConnectionLine, FlowEdge, FlowEdgeLabel };
