import * as React from "react";
import { enclosureParts, heavyPart, stressPart, translated, weldedParts } from "./fixtures";
import {
  formatMillimetres,
  type ModelBed,
  type ModelViewerLabelsInput,
  ModelViewer,
  ModelViewerCanvas,
  ModelViewerFrameButton,
  ModelViewerPanel,
  ModelViewerToolbar,
  ModelViewerViews,
} from "@/registry/three/ui/model-viewer/model-viewer";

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

/** A three-part kit on a 256 mm bed: orbit, views, section, explode, click a part. */
export default function ModelViewerDemo() {
  const parts = React.useMemo(() => enclosureParts(), []);
  const [selected, setSelected] = React.useState<string | null>("lid");
  const name = parts.find((p) => p.id === selected)?.name;
  return (
    <ModelViewer parts={parts} bed={BED} selectedId={selected} onSelect={setSelected} className="h-[420px] w-full">
      <ModelViewerCanvas />
      <ModelViewerToolbar />
      <ModelViewerPanel position="bottom-left" className="px-2 py-1 text-xs text-muted-foreground">
        {name ?? "Click a part"}
      </ModelViewerPanel>
    </ModelViewer>
  );
}

export const variants = {
  "Section, exploded, dimensions": () => {
    const parts = React.useMemo(() => enclosureParts(), []);
    return (
      <ModelViewer
        parts={parts}
        bed={BED}
        defaultSection={{ axis: "y", offset: 0, flip: true }}
        defaultExplode={0.6}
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
