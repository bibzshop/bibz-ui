/**
 * The editor's guards on untrusted content: embeds only load allowed players,
 * and a callout kind is checked as an own key (no prototype names).
 */
import { Editor } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { describe, expect, it, vi } from "vitest";

import { Callout, isCalloutKind } from "@/registry/editor/ui/editor-callout";
import { mediaExtensions, safeEmbedSrc } from "@/registry/editor/ui/editor-media";

describe("embed allowlist", () => {
  it("keeps the default players and refuses other pages", () => {
    expect(safeEmbedSrc("https://www.youtube-nocookie.com/embed/abc")).toBe(
      "https://www.youtube-nocookie.com/embed/abc",
    );
    expect(safeEmbedSrc("https://player.vimeo.com/video/123")).not.toBeNull();
    expect(safeEmbedSrc("https://www.loom.com/embed/xyz")).not.toBeNull();
    for (const bad of [
      "https://evil.example/embed/x",
      "https://www.youtube-nocookie.com.evil.example/embed/x",
      "https://www.youtube-nocookie.com/watch?v=x",
      "http://player.vimeo.com/video/1",
      "javascript:alert(1)",
      "data:text/html,hi",
    ])
      expect(safeEmbedSrc(bad), bad).toBeNull();
  });

  it("is extended by allowedEmbedHosts and enforced in parse, render and insert", () => {
    // happy-dom refuses to load parsed iframes and says so on the console: not what is tested here.
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const editor = new Editor({
      extensions: [StarterKit, ...mediaExtensions({ allowedEmbedHosts: ["embed.example.com/v/"] })],
      content:
        '<div data-embed><iframe src="https://evil.example/x"></iframe></div><div data-embed><iframe src="https://embed.example.com/v/1"></iframe></div>',
    });
    const html = editor.getHTML();
    expect(html).not.toContain("evil.example");
    expect(html).toContain("https://embed.example.com/v/1");
    expect(editor.commands.setEmbed({ src: "https://evil.example/page" })).toBe(false);
    expect(editor.commands.setEmbed({ src: "https://youtu.be/abc" })).toBe(true);
    editor.commands.setContent({
      type: "doc",
      content: [{ type: "embed", attrs: { src: "https://evil.example/forged" } }],
    });
    expect(editor.getHTML()).not.toContain("evil.example");
    editor.destroy();
    quiet.mockRestore();
  });
});

describe("callout kind", () => {
  it("accepts only own kinds", () => {
    expect(isCalloutKind("warning")).toBe(true);
    for (const bad of ["toString", "__proto__", "constructor", "hasOwnProperty", 1, null])
      expect(isCalloutKind(bad)).toBe(false);
  });

  it("renders a prototype name as the default kind", () => {
    const editor = new Editor({
      extensions: [StarterKit, Callout],
      content: '<div data-callout="toString"><p>x</p></div>',
    });
    expect(editor.getHTML()).toContain('data-callout="info"');
    editor.destroy();
  });
});
