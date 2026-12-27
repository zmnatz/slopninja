import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import App from "./App";
import { FakeAudioContext } from "./test-audio";

describe("App sound", () => {
  let audio: FakeAudioContext;
  let frames: FrameRequestCallback[];

  beforeEach(() => {
    audio = new FakeAudioContext("suspended");
    frames = [];
    vi.stubGlobal(
      "AudioContext",
      vi.fn(function () {
        return audio;
      }),
    );
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      frames.push(callback),
    );
    vi.stubGlobal("cancelAnimationFrame", () => {});
    // Every fruit comes up in the middle of the screen.
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("makes a sound when a swipe hits something, and none when it misses", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "SOLO" }));
    // Long enough for the first fruit to be in the air.
    act(() => {
      for (let i = 0; i < 70; i++) frames.shift()?.(0);
    });

    const canvas = container.querySelector("canvas")!;
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 5, clientY: 5 });
    expect(audio.started).toEqual([]);

    for (let y = 0; y < window.innerHeight; y += 20) {
      fireEvent.pointerMove(canvas, { pointerId: 1, clientX: window.innerWidth / 2, clientY: y });
    }
    expect(audio.started).not.toEqual([]);
  });

  it("wakes interrupted audio as soon as the screen is touched, before anything is hit", () => {
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "SOLO" }));
    audio.state = "suspended";

    const canvas = container.querySelector("canvas")!;
    fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 5, clientY: 5 });

    expect(audio.state).toBe("running");
  });
});
