import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { Leaderboard } from "./Leaderboard";

describe("Leaderboard", () => {
  afterEach(cleanup);

  it("invites the player to set the first score when there are none", () => {
    render(<Leaderboard entries={[]} />);

    expect(
      screen.getByText("No scores yet. Play a solo round to set the first one!"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("lists the scores, without the invitation, when there is one", () => {
    render(<Leaderboard entries={[{ name: "ZAV", score: 30 }]} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("ZAV")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
    expect(screen.queryByText(/No scores yet/)).not.toBeInTheDocument();
  });

  const three = [
    { name: "ZAV", score: 30 },
    { name: "ANA", score: 20 },
    { name: "BOB", score: 10 },
  ];

  it("tells screen readers which row was just added", () => {
    render(<Leaderboard entries={three} highlight={1} score={20} />);

    const current = screen.getByRole("listitem", { current: true });
    expect(current).toHaveTextContent("ANA");
  });

  it("marks no row as current when opened from the menu", () => {
    render(<Leaderboard entries={three} onBack={() => {}} />);

    for (const row of screen.getAllByRole("listitem")) {
      expect(row).not.toHaveAttribute("aria-current");
    }
  });
});
