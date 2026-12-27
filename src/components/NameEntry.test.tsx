import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { NameEntry } from "./NameEntry";

describe("NameEntry", () => {
  afterEach(cleanup);

  const press = (...letters: string[]) =>
    letters.forEach((letter) => fireEvent.click(screen.getByRole("button", { name: letter })));

  it("shows entered letters in the slots and only allows three", () => {
    render(<NameEntry score={5} onSubmit={vi.fn()} />);
    press("A", "B", "C");

    expect(screen.getByRole("group", { name: "Name" })).toHaveTextContent("ABC");
    expect(screen.getByRole("button", { name: "D" })).toBeDisabled();
  });

  it("deletes the last letter", () => {
    render(<NameEntry score={5} onSubmit={vi.fn()} />);
    press("A", "B");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.getByRole("group", { name: "Name" })).toHaveTextContent("A");
    expect(screen.getByRole("group", { name: "Name" })).not.toHaveTextContent("AB");
  });

  it("submits only a full name", () => {
    const onSubmit = vi.fn();
    render(<NameEntry score={5} onSubmit={onSubmit} />);
    press("Z", "A");
    expect(screen.getByRole("button", { name: "OK" })).toBeDisabled();
    press("V");
    fireEvent.click(screen.getByRole("button", { name: "OK" }));

    expect(onSubmit).toHaveBeenCalledWith("ZAV");
  });

  describe("with a physical keyboard", () => {
    const slots = () => screen.getByRole("group", { name: "Name" });

    /**
     * Presses a key like a browser: an unprevented Enter also clicks the focused button.
     * Returns whether the key was left to the browser.
     */
    const pressKey = (key: string, init: KeyboardEventInit = {}) => {
      const target = document.activeElement ?? document.body;
      const unprevented = fireEvent.keyDown(target, { key, ...init });
      if (unprevented && key === "Enter" && target instanceof HTMLButtonElement)
        fireEvent.click(target);
      return unprevented;
    };
    const typeKeys = (...keys: string[]) => keys.forEach((key) => pressKey(key));

    it("enters capital letters, at most three", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      typeKeys("z", "A", "v", "x");

      expect(slots().textContent).toBe("ZAV");
    });

    it("deletes the last letter with Backspace", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      typeKeys("Backspace", "a", "b", "Backspace");

      expect(slots().textContent).toBe("A");
    });

    it("submits with Enter only when the name is full", () => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      typeKeys("z", "a", "Enter");
      expect(onSubmit).not.toHaveBeenCalled();

      typeKeys("v", "Enter");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("ZAV");
    });

    it.each(["A", "Delete", "OK"])("acts once on Enter when %s has the focus", (button) => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      typeKeys("z", "a", "v");
      screen.getByRole("button", { name: button }).focus();
      pressKey("Enter");

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("ZAV");
      expect(slots().textContent).toBe("ZAV");
    });

    it("does nothing on Enter when a letter has the focus and the name is not full", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      pressKey("z");
      screen.getByRole("button", { name: "A" }).focus();
      pressKey("Enter");

      expect(slots().textContent).toBe("Z");
    });

    it("ignores the repeats of a held key", () => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      pressKey("a");
      pressKey("a", { repeat: true });
      expect(slots().textContent).toBe("A");

      typeKeys("b", "c", "Enter");
      screen.getByRole("button", { name: "OK" }).focus();
      pressKey("Enter", { repeat: true });
      expect(onSubmit).toHaveBeenCalledOnce();

      pressKey("Backspace");
      pressKey("Backspace", { repeat: true });
      expect(slots().textContent).toBe("AB");
    });

    it.each(["ctrlKey", "altKey", "metaKey"])("leaves keys with %s to the browser", (modifier) => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      typeKeys("a", "b");
      expect(pressKey("r", { [modifier]: true })).toBe(true);
      expect(pressKey("Backspace", { [modifier]: true })).toBe(true);
      expect(slots().textContent).toBe("AB");

      pressKey("c");
      expect(pressKey("Enter", { [modifier]: true })).toBe(true);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});
