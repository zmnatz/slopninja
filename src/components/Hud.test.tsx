import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { Hud } from "./Hud";

describe("Hud", () => {
  afterEach(cleanup);

  it("shows three hearts as one image named '3 lives'", () => {
    render(<Hud position="bottom" score={0} lives={3} />);

    expect(screen.getByRole("img")).toHaveAccessibleName("3 lives");
    expect(screen.getByRole("img")).toHaveTextContent(/^❤️❤️❤️$/);
  });

  it("names a single heart '1 life'", () => {
    render(<Hud position="bottom" score={0} lives={1} />);

    expect(screen.getByRole("img")).toHaveAccessibleName("1 life");
    expect(screen.getByRole("img")).toHaveTextContent(/^❤️$/);
  });

  it("still says '0 lives' when no hearts are left", () => {
    render(<Hud position="bottom" score={0} lives={0} />);

    expect(screen.getByRole("img")).toHaveAccessibleName("0 lives");
    expect(screen.getByRole("img")).toBeEmptyDOMElement();
  });
});
