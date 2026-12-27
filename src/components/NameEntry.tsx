import { useEffect, useState } from "react";
import { NAME_LENGTH } from "../game/leaderboard";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

interface NameEntryProps {
  score: number;
  onSubmit: (name: string) => void;
}

/** Three big letter slots and a pad drawn in the page, so the system keyboard never opens. */
export function NameEntry({ score, onSubmit }: NameEntryProps) {
  const [name, setName] = useState("");
  const isFull = name.length === NAME_LENGTH;

  const addLetter = (letter: string) =>
    setName((current) => (current.length < NAME_LENGTH ? current + letter : current));

  const deleteLetter = () => setName((current) => current.slice(0, -1));

  // No dependency list: the listener must see the current name and onSubmit.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      // Otherwise the browser also clicks the focused pad button.
      if (event.key === "Enter") event.preventDefault();
      if (event.repeat) return;
      if (/^[a-z]$/i.test(event.key)) addLetter(event.key.toUpperCase());
      else if (event.key === "Backspace") deleteLetter();
      else if (event.key === "Enter" && isFull) onSubmit(name);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <div className="menu name-entry">
      <h1>TOP 10!</h1>
      <p>Score: {score}. Enter your name:</p>
      <div className="name-slots" role="group" aria-label="Name">
        {Array.from({ length: NAME_LENGTH }, (_, i) => (
          <span key={i} className="name-slot" data-active={i === name.length}>
            {name[i] ?? ""}
          </span>
        ))}
      </div>
      <div className="letter-pad">
        {LETTERS.map((letter) => (
          <button
            key={letter}
            type="button"
            className="pad-key"
            disabled={isFull}
            onClick={() => addLetter(letter)}
          >
            {letter}
          </button>
        ))}
        <button
          type="button"
          className="pad-key pad-wide"
          aria-label="Delete"
          disabled={name.length === 0}
          onClick={deleteLetter}
        >
          ⌫
        </button>
        <button
          type="button"
          className="pad-key pad-wide"
          disabled={!isFull}
          onClick={() => onSubmit(name)}
        >
          OK
        </button>
      </div>
    </div>
  );
}
