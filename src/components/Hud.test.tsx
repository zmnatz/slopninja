import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { Hud } from "./Hud";

describe("Hud", () => {
  afterEach(cleanup);

  it("names the hearts with the number of lives", () => {
    render(<Hud position="bottom" score={0} lives={3} />);

    expect(screen.getByRole("img", { name: "3 lives" })).toHaveTextContent(/^❤️❤️❤️$/);
  });

  it("uses the singular for the last life", () => {
    render(<Hud position="bottom" score={0} lives={1} />);

    expect(screen.getByRole("img", { name: "1 life" })).toHaveTextContent(/^❤️$/);
  });

  it("still says the number when no hearts are left", () => {
    render(<Hud position="bottom" score={0} lives={0} />);

    expect(screen.getByRole("img", { name: "0 lives" })).toBeEmptyDOMElement();
  });

  it("says 0 lives when one slice hits two bombs on the last life", () => {
    render(<Hud position="bottom" score={0} lives={-1} />);

    expect(screen.getByRole("img", { name: "0 lives" })).toBeEmptyDOMElement();
  });
});
