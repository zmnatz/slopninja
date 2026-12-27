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

    /** Presses a key like a browser: an unprevented Enter also clicks the focused button. */
    const type = (key: string, init: KeyboardEventInit = {}) => {
      const target = document.activeElement ?? document.body;
      const unprevented = fireEvent.keyDown(target, { key, ...init });
      if (unprevented && key === "Enter" && target instanceof HTMLButtonElement)
        fireEvent.click(target);
      return unprevented;
    };

    it("enters capital letters, at most three", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      ["z", "A", "v", "x"].forEach((key) => type(key));

      expect(slots().textContent).toBe("ZAV");
    });

    it("deletes the last letter with Backspace", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      ["Backspace", "a", "b", "Backspace"].forEach((key) => type(key));

      expect(slots().textContent).toBe("A");
    });

    it("submits with Enter only when the name is full", () => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      ["z", "a", "Enter"].forEach((key) => type(key));
      expect(onSubmit).not.toHaveBeenCalled();

      ["v", "Enter"].forEach((key) => type(key));
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("ZAV");
    });

    it.each(["A", "Delete", "OK"])("acts once on Enter when %s has the focus", (button) => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      ["z", "a", "v"].forEach((key) => type(key));
      screen.getByRole("button", { name: button }).focus();
      type("Enter");

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("ZAV");
      expect(slots().textContent).toBe("ZAV");
    });

    it("does nothing on Enter when a letter has the focus and the name is not full", () => {
      render(<NameEntry score={5} onSubmit={vi.fn()} />);
      type("z");
      screen.getByRole("button", { name: "A" }).focus();
      type("Enter");

      expect(slots().textContent).toBe("Z");
    });

    it("ignores the repeats of a held key", () => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      type("a");
      type("a", { repeat: true });
      expect(slots().textContent).toBe("A");

      ["b", "c", "Enter"].forEach((key) => type(key));
      screen.getByRole("button", { name: "OK" }).focus();
      type("Enter", { repeat: true });
      expect(onSubmit).toHaveBeenCalledOnce();

      type("Backspace");
      type("Backspace", { repeat: true });
      expect(slots().textContent).toBe("AB");
    });

    it.each(["ctrlKey", "altKey", "metaKey"])("leaves keys with %s to the browser", (modifier) => {
      const onSubmit = vi.fn();
      render(<NameEntry score={5} onSubmit={onSubmit} />);
      ["a", "b"].forEach((key) => type(key));
      expect(type("r", { [modifier]: true })).toBe(true);
      expect(type("Backspace", { [modifier]: true })).toBe(true);
      expect(slots().textContent).toBe("AB");

      type("c");
      expect(type("Enter", { [modifier]: true })).toBe(true);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});
