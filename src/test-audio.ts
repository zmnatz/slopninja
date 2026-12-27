/** A stand-in for AudioContext, which jsdom lacks. It records which sources were started. */
export class FakeAudioContext {
  started: ("noise" | "tone")[] = [];
  currentTime = 0;
  sampleRate = 100;
  destination = {};
  state: AudioContextState;

  constructor(state: AudioContextState = "running") {
    this.state = state;
  }

  resume() {
    this.state = "running";
    return Promise.resolve();
  }

  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }

  createBufferSource() {
    return this.source("noise");
  }

  createOscillator() {
    return this.source("tone");
  }

  createGain() {
    return { ...node(), gain: param() };
  }

  createBiquadFilter() {
    return { ...node(), frequency: param() };
  }

  private source(kind: "noise" | "tone") {
    return {
      ...node(),
      frequency: param(),
      start: () => void this.started.push(kind),
      stop: () => {},
    };
  }
}

const node = () => ({ connect: <T>(next: T) => next });
const param = () => ({ setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} });
