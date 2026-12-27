interface HudProps {
  position: "bottom" | "top";
  score: number;
  lives: number;
}

export function Hud({ position, score, lives }: HudProps) {
  return (
    <div className={`hud hud-${position}`}>
      <span>SCORE: {score}</span>
      <span>
        LIVES:{" "}
        <span role="img" aria-label={`${lives} ${lives === 1 ? "life" : "lives"}`}>
          {"❤️".repeat(Math.max(0, lives))}
        </span>
      </span>
    </div>
  );
}
