import * as React from "react";
import { Matrix4 } from "three";
import { Slider } from "@/registry/base/ui/slider";
import { Move, RotateCw } from "@/registry/core/lib/icons";
import {
  coplanarFaces,
  formatMillimetres,
  type ModelBed,
  type ModelPart,
  type ModelPick,
  ModelViewer,
  type ModelViewerApi,
  ModelViewerButton,
  ModelViewerCanvas,
  ModelViewerFrameButton,
  ModelViewerGizmo,
  type ModelViewerLabelsInput,
  ModelViewerPanel,
  ModelViewerToolbar,
  ModelViewerToolbarSeparator,
  ModelViewerViews,
} from "@/registry/three/ui/model-viewer/model-viewer";
import { enclosureParts, heavyPart, lanternParts, stressPart, translated, weldedParts } from "./fixtures";

const BED: ModelBed = { x: 256, y: 256, z: 256 };

const FRENCH: ModelViewerLabelsInput = {
  figure: "Modèle 3D",
  unavailable: "Aperçu 3D indisponible",
  parts: (n) => `${n} pièce${n > 1 ? "s" : ""}`,
  length: (mm) => formatMillimetres(mm, "fr-FR"),
  toolbar: "Outils de la vue 3D",
  views: "Vues",
  view: {
    front: "Face",
    back: "Arrière",
    left: "Gauche",
    right: "Droite",
    top: "Dessus",
    bottom: "Dessous",
    iso: "Iso",
  },
  frame: "Recadrer",
  grid: "Grille du plateau",
  volume: "Volume d'impression",
  dimensions: "Cotes",
  section: "Coupe",
  sectionAxis: "Axe de coupe",
  flipSection: "Garder l'autre côté",
  clearSection: "Retirer",
  position: "Position",
  sectionPosition: "Position de la coupe",
  explode: "Vue éclatée",
  explodeAmount: "Éclatement",
  explodeFactor: "Facteur d'éclatement",
  factor: (v) => `×${v.toFixed(2).replace(".", ",")}`,
};

/** A lantern pulled apart along its axis: drag the slider, turn it, click a part. */
export default function ModelViewerDemo() {
  const parts = React.useMemo(() => lanternParts(), []);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [apart, setApart] = React.useState(1.1);
  const name = parts.find((p) => p.id === selected)?.name;
  return (
    <ModelViewer
      parts={parts}
      bed={{ x: 140, y: 140, z: 200 }}
      selectedId={selected}
      onSelect={setSelected}
      explode={apart}
      onExplodeChange={setApart}
      className="h-[min(38rem,80vh)] w-full"
    >
      <ModelViewerCanvas />
      <ModelViewerToolbar />
      <ModelViewerPanel position="bottom" className="mb-4 flex h-11 items-center gap-4 px-4">
        <span className="w-20 truncate">{name ?? "Lantern"}</span>
        <Slider
          className="w-40 sm:w-56"
          aria-label="Pull apart"
          min={0}
          max={1.5}
          step={0.01}
          value={[apart]}
          onValueChange={([v = 0]) => setApart(v)}
        />
      </ModelViewerPanel>
    </ModelViewer>
  );
}

/** Hover shows the flat face under the pointer; a click picks it and reads its point and normal. */
function PickAFace() {
  const base = React.useMemo(() => enclosureParts(), []);
  const [hovered, setHovered] = React.useState<{ partId: string; faces: Uint32Array } | null>(null);
  const [picked, setPicked] = React.useState<ModelPick | null>(null);
  const [pickedFaces, setPickedFaces] = React.useState<Uint32Array | null>(null);
  const faceOf = React.useCallback(
    (pick: ModelPick) => coplanarFaces(base.find((p) => p.id === pick.partId) as ModelPart, pick.faceIndex),
    [base],
  );
  const parts = React.useMemo(
    () =>
      base.map((p) => ({
        ...p,
        highlightedFaces:
          picked?.partId === p.id && pickedFaces ? pickedFaces : hovered?.partId === p.id ? hovered.faces : undefined,
      })),
    [base, hovered, picked, pickedFaces],
  );
  const last = React.useRef("");
  const onHover = React.useCallback(
    (pick: ModelPick | null) => {
      const key = pick ? `${pick.partId}:${pick.faceIndex}` : "";
      if (key === last.current) return;
      last.current = key;
      setHovered(pick ? { partId: pick.partId, faces: faceOf(pick) } : null);
    },
    [faceOf],
  );
  const round = (v: number[]) => v.map((x) => Math.round(x * 10) / 10).join(", ");
  return (
    <ModelViewer
      parts={parts}
      bed={BED}
      onHover={onHover}
      onPick={(pick) => {
        setPicked(pick);
        setPickedFaces(faceOf(pick));
      }}
      className="h-[420px] w-full"
    >
      <ModelViewerCanvas />
      <ModelViewerToolbar />
      <ModelViewerPanel position="bottom-left" className="px-2 py-1 font-mono text-2xs text-muted-foreground">
        {picked
          ? `${picked.partId} · face ${picked.faceIndex} · point ${round(picked.point)} · normal ${round(picked.normal)}`
          : "Hover a face, click to pick it"}
      </ModelViewerPanel>
    </ModelViewer>
  );
}

/** Twenty parts moved every frame through `apiRef.setTransforms`: no React render, no new geometry. */
function AnimatedAssembly() {
  const parts = React.useMemo(() => {
    const [cube] = enclosureParts();
    return Array.from({ length: 20 }, (_, i) => ({
      ...(cube as ModelPart),
      id: `p${i}`,
      name: `Part ${i + 1}`,
      material: { color: `hsl(${i * 18} 65% 55%)`, finish: "matte" as const },
      transform: new Matrix4().makeScale(0.3, 0.3, 0.3).setPosition(Math.cos(i) * 60, Math.sin(i) * 60, 0).elements,
    }));
  }, []);
  const api = React.useRef<ModelViewerApi>(null);
  const [cost, setCost] = React.useState("");
  React.useEffect(() => {
    let frame = 0;
    let count = 0;
    let spent = 0;
    const m = new Matrix4();
    const s = new Matrix4().makeScale(0.3, 0.3, 0.3);
    const tick = (now: number) => {
      const t0 = performance.now();
      const transforms: Record<string, number[]> = {};
      for (let i = 0; i < 20; i++) {
        const a = now / 1500 + (i / 20) * Math.PI * 2;
        m.makeRotationZ(a * 2).premultiply(
          new Matrix4().makeTranslation(Math.cos(a) * 70, Math.sin(a) * 70, 10 + 10 * Math.sin(a * 3 + i)),
        );
        transforms[`p${i}`] = m.clone().multiply(s).toArray();
      }
      api.current?.setTransforms(transforms);
      spent += performance.now() - t0;
      if (++count === 60) {
        setCost(`${(spent / count).toFixed(3)} ms / frame to move 20 parts`);
        count = 0;
        spent = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <ModelViewer parts={parts} bed={BED} apiRef={api} className="h-[420px] w-full">
      <ModelViewerCanvas />
      <ModelViewerPanel position="bottom-left" className="px-2 py-1 font-mono text-2xs text-muted-foreground" data-cost>
        {cost || "…"}
      </ModelViewerPanel>
    </ModelViewer>
  );
}

/** Select a part, then move or turn it; the new transform comes back on release. */
function MoveAndTurn() {
  const [parts, setParts] = React.useState(() => enclosureParts());
  const [mode, setMode] = React.useState<"translate" | "rotate">("translate");
  return (
    <ModelViewer parts={parts} bed={BED} defaultSelectedId="lid" className="h-[420px] w-full">
      <ModelViewerCanvas
        scene={
          <ModelViewerGizmo
            mode={mode}
            translationSnap={1}
            rotationSnap={15}
            onTransformChange={(id, matrix, phase) => {
              if (phase === "end") setParts((list) => list.map((p) => (p.id === id ? { ...p, transform: matrix } : p)));
            }}
          />
        }
      />
      <ModelViewerToolbar>
        <ModelViewerViews />
        <ModelViewerFrameButton />
        <ModelViewerToolbarSeparator />
        <ModelViewerButton label="Move" active={mode === "translate"} onClick={() => setMode("translate")}>
          <Move />
        </ModelViewerButton>
        <ModelViewerButton label="Turn" active={mode === "rotate"} onClick={() => setMode("rotate")}>
          <RotateCw />
        </ModelViewerButton>
      </ModelViewerToolbar>
    </ModelViewer>
  );
}

export const variants = {
  "Pick and hover a face": PickAFace,
  "Animated assembly (20 parts)": AnimatedAssembly,
  "Move and turn (gizmo)": MoveAndTurn,
  "Section, exploded, dimensions": () => {
    const parts = React.useMemo(() => lanternParts(), []);
    return (
      <ModelViewer
        parts={parts}
        bed={BED}
        defaultSection={{ axis: "y", offset: 0, flip: true }}
        defaultExplode={0.4}
        defaultOverlays={{ dimensions: true }}
        className="h-[420px] w-full"
      />
    );
  },
  "Off the origin, corner bed": () => {
    // The kit placed by matrices at (150, 110) on a bed whose (0, 0) is its front-left corner, cut through the box.
    const parts = React.useMemo(() => enclosureParts().map((p) => translated(p, 150, 110, 0)), []);
    return (
      <ModelViewer
        parts={parts}
        bed={{ x: 256, y: 256, z: 256, origin: "corner" }}
        defaultSection={{ axis: "z", offset: 15 }}
        defaultExplode={0.3}
        className="h-[420px] w-full"
      />
    );
  },
  "Welded CAD mesh (crease 30°)": () => {
    const parts = React.useMemo(() => weldedParts(), []);
    return <ModelViewer parts={parts} bed={{ x: 180, y: 180 }} className="h-80 w-full" />;
  },
  "Same mesh smoothed through (crease 180°)": () => {
    const parts = React.useMemo(() => weldedParts(), []);
    return <ModelViewer parts={parts} bed={{ x: 180, y: 180 }} creaseAngle={180} className="h-80 w-full" />;
  },
  "French labels": () => {
    const parts = React.useMemo(() => enclosureParts(), []);
    return (
      <ModelViewer
        parts={parts}
        bed={BED}
        defaultOverlays={{ dimensions: true }}
        labels={FRENCH}
        className="h-80 w-full"
      />
    );
  },
  "Colour per vertex": () => {
    const parts = React.useMemo(() => [stressPart()], []);
    return <ModelViewer parts={parts} bed={{ x: 180, y: 180 }} className="h-[420px] w-full" />;
  },
  "500k triangles": () => {
    const parts = React.useMemo(() => [heavyPart(500_000)], []);
    return (
      <ModelViewer parts={parts} bed={BED} defaultOverlays={{ volume: true }} className="h-[420px] w-full">
        <ModelViewerCanvas />
        <ModelViewerToolbar />
        <ModelViewerPanel position="bottom-left" className="px-2 py-1 text-xs text-muted-foreground">
          {parts[0]?.name}
        </ModelViewerPanel>
      </ModelViewer>
    );
  },
  "Your own toolbar": () => {
    const parts = React.useMemo(() => enclosureParts(), []);
    return (
      <ModelViewer parts={parts} className="h-80 w-full">
        <ModelViewerCanvas />
        <ModelViewerToolbar position="bottom-right">
          <ModelViewerViews views={["front", "back", "left", "right", "top", "iso"]} />
          <ModelViewerFrameButton />
        </ModelViewerToolbar>
      </ModelViewer>
    );
  },
  "Static renderer": () => {
    const parts = React.useMemo(() => enclosureParts(), []);
    return <ModelViewer parts={parts} renderer="static" className="h-48 w-full" />;
  },
};

export const props = [
  {
    name: "parts",
    type: "ModelPart[]",
    description:
      "`{ id, name?, positions: Float32Array, indices?: Uint32Array, normals?, colors? (rgb or rgba per vertex, replaces the colour), material? (print-material props), transform? (4×4, column-major), visible?, highlighted? }`, in mm, Z up.",
  },
  {
    name: "bed",
    type: "{ x, y, z?, origin? }",
    description: "The printer's bed in mm: grid, build volume, framing when empty.",
  },
  { name: "selectedId / onSelect", type: "string | null", description: "The part clicked (`null` on the background)." },
  {
    name: "explode / onExplodeChange",
    type: "number",
    default: "0",
    description: "Each part moves away from the centre by this factor.",
  },
  {
    name: "section / onSectionChange",
    type: "{ axis, offset, flip? } | null",
    default: "null",
    description: "A cut along x, y or z at `offset` mm, with filled caps.",
  },
  {
    name: "overlays / onOverlaysChange",
    type: "{ grid?, volume?, dimensions? }",
    default: "{ grid: true }",
    description: "Bed grid, build volume wireframe, bounding dimensions.",
  },
  {
    name: "view",
    type: "front | back | left | right | top | bottom | iso",
    default: '"iso"',
    description: "The first camera.",
  },
  { name: "fitKey", type: "unknown", description: "Frames the parts again when it changes (a new model)." },
  {
    name: "onPick",
    type: "(pick: ModelPick) => void",
    description:
      "A click on a part: `{ partId, faceIndex, point, normal, partPoint, partNormal, event }`, world (as drawn) and part frames, in mm. `onSelect` still fires.",
  },
  {
    name: "onHover",
    type: "(pick: ModelPick | null) => void",
    description: "The pointer over a part; costs nothing when not passed.",
  },
  {
    name: "apiRef",
    type: "Ref<ModelViewerApi>",
    description: "`frame`, `setView`, `setTransforms(record)` to animate without React renders, `getTransform(id)`.",
  },
  { name: "renderer", type: '"auto" | "static"', default: '"auto"', description: "`static` never starts WebGL." },
  {
    name: "creaseAngle",
    type: "number",
    default: "30",
    description:
      "For parts without `normals`: smooth across edges gentler than this (degrees), sharp beyond; a part's own `creaseAngle` wins.",
  },
  {
    name: "labels",
    type: "Partial<ModelViewerLabels>",
    description:
      'Every text, to translate (`MODEL_VIEWER_LABELS`); `length(mm)` formats lengths, e.g. `formatMillimetres(mm, "fr-FR")`.',
  },
];

export const layout = "padded";
