import { useEffect, useRef, type PointerEvent } from "react";
import { releasePointer, touchPoint } from "../game/engine";
import { drawGame } from "../game/render";
import { followViewport, startSession } from "../game/session";
import type { Game, Hit, Snapshot } from "../game/types";

interface GameCanvasProps {
  game: Game | null;
  onChange: (snapshot: Snapshot) => void;
  /** Called with what a touch cut through, when it cut through anything. */
  onHit: (hits: Hit[]) => void;
}

export function GameCanvas({ game, onChange, onHit }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // The backing store is scaled by devicePixelRatio so lines stay sharp on retina iPads.
    return followViewport(
      canvas,
      game,
      () => ({
        width: window.innerWidth,
        height: window.innerHeight,
        ratio: window.devicePixelRatio || 1,
      }),
      (listener) => {
        window.addEventListener("resize", listener);
        return () => window.removeEventListener("resize", listener);
      },
    );
  }, [game]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!game || !ctx) return;

    return startSession(game, {
      draw: (current) => drawGame(ctx, current),
      onChange,
      schedule: (callback) => requestAnimationFrame(callback),
      cancel: (id) => cancelAnimationFrame(id),
      now: () => performance.now(),
    });
  }, [game, onChange]);

  const handlePointer = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!game) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const hits = touchPoint(
      game,
      event.pointerId,
      event.clientX - rect.left,
      event.clientY - rect.top,
      performance.now(),
    );
    if (hits.length > 0) onHit(hits);
  };

  const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    if (game) releasePointer(game, event.pointerId);
  };

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      onPointerDown={handlePointer}
      onPointerMove={handlePointer}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    />
  );
}
