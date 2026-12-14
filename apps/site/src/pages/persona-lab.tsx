// TEMPORARY dev harness (not shipped): renders personas from the query string.
//   /persona-lab?design=morph&kind=entity&hands=tentacles&mood=idle&size=220
//   &grid=<part key | kind | mood | design>  one cell per value of that field
//   &frozen=1  still frames
import { useSearchParams } from "react-router";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  PERSONA_PARTS,
  Persona,
  type PersonaLook,
  type PersonaMood,
  readPersonaLook,
} from "@/registry/agents/ui/persona/persona";

export function PersonaLabPage() {
  const [params] = useSearchParams();
  const look = readPersonaLook(Object.fromEntries(params), DEFAULT_PERSONA_LOOK);
  const mood = (params.get("mood") ?? "idle") as PersonaMood;
  const size = Number(params.get("size") ?? 200);
  const frozen = params.get("frozen") === "1";
  const framing = params.get("framing") === "head" ? "head" : "full";
  const grid = params.get("grid");
  const lists: Record<string, readonly string[]> = {
    ...PERSONA_PARTS,
    kind: PERSONA_KINDS,
    design: PERSONA_DESIGNS,
    mood: PERSONA_MOODS,
  };
  const values = grid ? (lists[grid] ?? []) : [null];
  return (
    <div id="lab" style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 16 }}>
      {values.map((v, i) => (
        <div key={v ?? "one"} style={{ display: "grid", justifyItems: "center", gap: 4 }}>
          <Persona
            look={(v && grid && grid !== "mood" ? { ...look, [grid]: v } : look) as PersonaLook}
            mood={grid === "mood" && v ? (v as PersonaMood) : mood}
            size={size}
            frozen={frozen}
            framing={framing}
            seed={i}
          />
          {v ? <code style={{ fontSize: 11 }}>{v}</code> : null}
        </div>
      ))}
    </div>
  );
}
