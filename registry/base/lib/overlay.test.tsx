/** A modal opened by something that is not its Trigger gives focus back to it, in the window or in a container. */
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";

type Parts = Record<string, React.ElementType>;
const SOURCES = {
  radix: import.meta.glob<Parts>("../ui/{dialog,alert-dialog,sheet,drawer}.tsx"),
  "base-ui": import.meta.glob<Parts>("../ui/{dialog,alert-dialog,sheet,drawer}.base-ui.tsx", {
    query: "?primitives=base-ui",
  }),
  "ui-sdk": import.meta.glob<Parts>("../ui/{dialog,alert-dialog,sheet,drawer}.ui-sdk.tsx", {
    query: "?primitives=ui-sdk",
  }),
};
const MODALS = { dialog: "Dialog", "alert-dialog": "AlertDialog", sheet: "Sheet", drawer: "Drawer" };

afterEach(cleanup);

const cases = (Object.keys(SOURCES) as (keyof typeof SOURCES)[]).flatMap((library) =>
  Object.keys(MODALS).flatMap((file) => [false, true].map((contained) => [library, file, contained] as const)),
);

function Page({ parts, name, contained }: { parts: Parts; name: string; contained: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [frame, setFrame] = React.useState<HTMLElement | null>(null);
  const part = (suffix: string) => parts[name + suffix] as React.ElementType;
  const [Root, Content, Title, Description] = [part(""), part("Content"), part("Title"), part("Description")];
  return (
    <div ref={setFrame}>
      <button type="button" onClick={() => setOpen(true)}>
        opener
      </button>
      <Root open={open} onOpenChange={setOpen} {...(contained && { container: frame })}>
        <Content>
          <Title>Title</Title>
          <Description>Text</Description>
          <button type="button" onClick={() => setOpen(false)}>
            done
          </button>
        </Content>
      </Root>
    </div>
  );
}

describe("focus on close", () => {
  it.each(cases)("%s %s, contained: %s", async (library, file, contained) => {
    const suffix = library === "radix" ? "" : `.${library}`;
    const parts = (await SOURCES[library][`../ui/${file}${suffix}.tsx`]?.()) as Parts;
    const name = MODALS[file as keyof typeof MODALS];
    const page = render(<Page parts={parts} name={name} contained={contained} />);
    const opener = page.getByText("opener");
    opener.focus();
    fireEvent.click(opener);
    const done = await page.findByText("done");
    done.focus();
    const panel = done.closest("[data-slot$=-content]") as HTMLElement;
    fireEvent.click(done);
    // Vaul injects a closing animation that happy-dom never ends.
    const animationName = getComputedStyle(panel).animationName;
    panel.dispatchEvent(Object.assign(new Event("animationend", { bubbles: true }), { animationName }));
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});
