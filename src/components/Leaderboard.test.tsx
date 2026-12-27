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
});
