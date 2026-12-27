import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { createSounds } from "./sound";
import { FakeAudioContext } from "./test-audio";

const setup = (state: AudioContextState = "running") => {
  const audio = new FakeAudioContext(state);
  const open = vi.fn(() => audio as unknown as AudioContext);
  return { audio, open, sounds: createSounds(open) };
};

describe("createSounds", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "audioSession");
  });

  it("plays a sound for a fruit and another for a bomb", () => {
    const fruit = setup();
    fruit.sounds.unlock();
    fruit.sounds.play(["fruit"]);

    const bomb = setup();
    bomb.sounds.unlock();
    bomb.sounds.play(["bomb"]);

    expect(fruit.audio.started).toEqual(["noise"]);
    expect(bomb.audio.started).toEqual(["noise", "tone"]);
  });

  it("plays each sound once when one touch hits several fruits", () => {
    const { audio, sounds } = setup();
    sounds.unlock();

    sounds.play(["fruit", "fruit", "fruit"]);

    expect(audio.started).toEqual(["noise"]);
  });

  it("leaves audio alone until it is unlocked, and opens it only once", () => {
    const { audio, open, sounds } = setup();

    sounds.play(["fruit"]);
    expect(open).not.toHaveBeenCalled();
    expect(audio.started).toEqual([]);

    sounds.unlock();
    sounds.unlock();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("wakes suspended audio, and drops the hit instead of playing it late", () => {
    const { audio, sounds } = setup("suspended");
    sounds.unlock();
    audio.state = "suspended";

    sounds.play(["fruit"]);
    expect(audio.started).toEqual([]);

    sounds.play(["fruit"]);
    expect(audio.started).toEqual(["noise"]);
  });

  it("asks for an ambient audio session, which obeys the silent switch", () => {
    const session = { type: "auto" };
    Object.defineProperty(navigator, "audioSession", { value: session, configurable: true });

    setup().sounds.unlock();

    expect(session.type).toBe("ambient");
  });

  it("stays silent where the browser has no audio", () => {
    const sounds = createSounds(() => {
      throw new Error("no audio");
    });

    sounds.unlock();

    expect(() => sounds.play(["bomb"])).not.toThrow();
  });
});
