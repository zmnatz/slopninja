interface HudProps {
  position: "bottom" | "top";
  score: number;
  lives: number;
}

export function Hud({ position, score, lives }: HudProps) {
  const livesLeft = Math.max(0, lives);
  return (
    <div className={`hud hud-${position}`}>
      <span>SCORE: {score}</span>
      <span>
        LIVES:{" "}
        <span role="img" aria-label={`${livesLeft} ${livesLeft === 1 ? "life" : "lives"}`}>
          {"❤️".repeat(livesLeft)}
        </span>
      </span>
    </div>
  );
}
