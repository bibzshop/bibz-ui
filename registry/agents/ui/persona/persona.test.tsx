import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BOT_LOOK } from "@/registry/agents/ui/agent-mascot/agent-mascot";

import { personaAnatomy } from "./anatomy";
import { buildPersonaMesh, projectPersonaMesh } from "./mesh";
import {
  DEFAULT_PERSONA_LOOK,
  PERSONA_DESIGNS,
  PERSONA_KINDS,
  PERSONA_MOODS,
  Persona,
  type PersonaLook,
  personaBotLook,
  personaFromBotLook,
  readPersonaLook,
} from "./persona";

afterEach(cleanup);

const look = (patch: Partial<PersonaLook> = {}): PersonaLook => ({
  ...DEFAULT_PERSONA_LOOK,
  design: "lowpoly",
  kind: "robot",
  eyes: "round",
  hat: "antenna",
  color: "cobalt",
  ...patch,
});

describe("Persona", () => {
  it("renders every design × kind × mood without a React error", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      for (const design of PERSONA_DESIGNS)
        for (const kind of PERSONA_KINDS)
          for (const mood of PERSONA_MOODS) {
            const { container, unmount } = render(<Persona look={look({ design, kind })} mood={mood} frozen />);
            expect(container.querySelector("[data-slot=persona]")?.getAttribute("data-design")).toBe(design);
            unmount();
          }
      expect(errors.mock.calls.map((c) => String(c[0]))).toEqual([]);
    } finally {
      errors.mockRestore();
    }
  });

  it("draws each design with its own technique, not one drawing restyled", () => {
    const html = (design: PersonaLook["design"]) =>
      render(<Persona look={look({ design })} frozen />).container.innerHTML;
    const lowpoly = html("lowpoly");
    expect(lowpoly.match(/<polygon/g)?.length ?? 0).toBeGreaterThan(80);
    expect(lowpoly).toContain("var(--s-base-");
    const morph = html("morph");
    expect(morph).toContain("linearGradient");
    expect(morph).toContain("clipPath");
    expect(morph).not.toContain("<polygon");
    const clay = html("clay");
    expect(clay.match(/radialGradient/g)?.length ?? 0).toBeGreaterThan(5);
    expect(clay).toContain("feDropShadow");
    const paper = html("paper");
    expect(paper).toContain("feTurbulence");
    expect(paper).not.toContain("radialGradient");
    const line = html("line");
    expect(line).toContain("pz-draw");
    expect(line).toContain("<pattern");
    expect(html("bitmap")).toContain("<canvas");
  });

  it("is decorative without a label and an image with one", () => {
    const { container } = render(<Persona frozen />);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    cleanup();
    const named = render(<Persona frozen label="Bolt" />).container.firstElementChild;
    expect(named?.getAttribute("role")).toBe("img");
    expect(named?.getAttribute("aria-label")).toBe("Bolt");
  });

  it("tints with the mood and animates only when not frozen", () => {
    const err = render(<Persona mood="error" frozen />).container.firstElementChild;
    expect(err?.getAttribute("data-tint")).toBe("destructive");
    expect(err?.classList.contains("pz-anim")).toBe(false);
    cleanup();
    const live = render(<Persona mood="idle" />).container.firstElementChild;
    expect(live?.classList.contains("pz-anim")).toBe(true);
  });
});

describe("the low-poly mesh", () => {
  it("culls back faces and sorts the rest back to front", () => {
    const anatomy = personaAnatomy("creature", "round", "horns");
    const mesh = buildPersonaMesh(anatomy, 1);
    const faces = projectPersonaMesh(mesh, { yaw: 0.4, pitch: 0, roll: 0, pivot: [60, 80, 0] }, 10);
    expect(faces.length).toBeGreaterThan(mesh.faces.length * 0.3);
    expect(faces.length).toBeLessThan(mesh.faces.length);
    for (const f of faces) expect(f.level).toBeGreaterThanOrEqual(0);
  });

  it("shades a turned mesh differently", () => {
    const mesh = buildPersonaMesh(personaAnatomy("orb", "cyclops", "none"), 2);
    const levels = (yaw: number) =>
      projectPersonaMesh(mesh, { yaw, pitch: 0, roll: 0, pivot: [60, 70, 0] }, 10)
        .map((f) => f.level)
        .join();
    expect(levels(0)).not.toBe(levels(0.6));
  });
});

describe("looks", () => {
  it("reads a stored look leniently", () => {
    expect(readPersonaLook({ design: "clay", kind: "nope", color: "jade" })).toMatchObject({
      design: "clay",
      kind: "robot",
      color: "jade",
    });
    expect(readPersonaLook(null).design).toBe("pixel");
    expect(readPersonaLook({ accessory: "leaf", item: "nope" })).toMatchObject({ hat: "sprout", item: "none" });
  });

  it("turns an old mascot look into a bitmap persona that draws the same mascot", () => {
    const old = { ...DEFAULT_BOT_LOOK, ears: "cat" as const, color: "ruby" as const };
    const persona = personaFromBotLook(old, "pixel");
    expect(persona).toMatchObject({ design: "bitmap", kind: "creature", color: "ruby" });
    expect(personaBotLook(persona)).toEqual(old);
    expect(persona.bitmap?.render).toBe("pixel");
  });
});

describe("in the agent editor", () => {
  it("shows a saved mascot as a bitmap persona, and stores the design picked", async () => {
    const { fireEvent, screen } = await import("@testing-library/react");
    const { AgentEditor, EMPTY_AGENT_DRAFT } = await import("@/registry/agents/ui/agent-editor/agent-editor");
    const onChange = vi.fn();
    const old = { ...EMPTY_AGENT_DRAFT, name: "Old", look: { ...DEFAULT_BOT_LOOK, color: "jade" as const } };
    render(<AgentEditor value={old} onChange={onChange} tabs={["appearance"]} inventory={false} />);
    const bitmap = screen.getByRole("radio", { name: /Bitmap/ });
    expect(bitmap.getAttribute("aria-checked")).toBe("true");
    expect(document.querySelector("[data-slot=agent-look-picker]")).not.toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Clay/ }));
    const next = onChange.mock.calls.at(-1)?.[0];
    expect(next.persona).toMatchObject({ design: "clay", color: "jade" });
    expect(next.look.color).toBe("jade");
  });
});
