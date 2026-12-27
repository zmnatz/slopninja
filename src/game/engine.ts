import { FRUIT_KINDS, type FruitName } from "./fruits";
import { locate, midline, type Side } from "./playfield";
import type {
  Field,
  Fruit,
  FruitHalf,
  Game,
  GameMode,
  Hit,
  Particle,
  Snapshot,
  Splatter,
} from "./types";

export const STARTING_LIVES = 3;

// Spawning gets faster as a player's score climbs, up to a cap.
const SPAWN_INTERVAL_FRAMES = 55;
const MAX_SPAWN_SPEEDUP = 25;
const POINTS_PER_SPEEDUP = 5;

const FRUIT_GRAVITY = 0.35;
const FRUIT_FLOOR_MARGIN = 100;
const FRUIT_CEILING_MARGIN = 50;
// The highest a toss may rise, as a share of the player's frame height.
const MAX_APEX_FRACTION = 0.85;

const HALF_GRAVITY = 0.38;
const HALF_DECAY = 0.02;
const HALF_SEPARATION = 3;
const HALF_SPIN = 0.1;

const PARTICLE_COUNT = 15;
const PARTICLE_GRAVITY = 0.3;
const BOMB_PARTICLE_COLOR = "#ff3333";
const BOMB_SPLATTER_COLOR = "#333333";
const SPLATTER_ALPHA = 0.5;

const SLICE_PADDING = 20;
const TRAIL_LIFETIME_MS = 150;

// Spawning picks uniformly from this list, in table order.
const FRUIT_LIST = Object.values(FRUIT_KINDS);

export function createGame(
  mode: GameMode,
  width: number,
  height: number,
  random: () => number = Math.random,
): Game {
  return {
    mode,
    status: "playing",
    width,
    height,
    bottom: createField(),
    top: createField(),
    trails: new Map(),
    random,
  };
}

/** Keeps the playfield in step with the window. Fruit already in the air is not re-laid out. */
export function resizeGame(game: Game, width: number, height: number): void {
  game.width = width;
  game.height = height;
}

export function summarize(game: Game): Snapshot {
  return {
    status: game.status,
    mode: game.mode,
    bottom: { score: game.bottom.score, lives: game.bottom.lives },
    top: { score: game.top.score, lives: game.top.lives },
  };
}

export function describeResult(snapshot: Snapshot): { title: string; detail: string } {
  if (snapshot.mode === 1) {
    return { title: "GAME OVER", detail: `Final Score: ${snapshot.bottom.score}` };
  }

  const { bottom, top } = snapshot;
  let title = "IT'S A TIE!";
  if (bottom.score > top.score) title = "PLAYER 1 (BOTTOM) WINS!";
  if (top.score > bottom.score) title = "PLAYER 2 (TOP) WINS!";

  const margin = Math.abs(bottom.score - top.score);
  const scores = `Final Scores — Bottom: ${bottom.score} | Top: ${top.score}`;

  return { title, detail: margin > 0 ? `Won by ${margin}! ${scores}` : scores };
}

/** Advances one frame: spawns, moves and culls fruit, and expires old trail points. */
export function stepGame(game: Game, now: number): void {
  if (game.status !== "playing") return;

  stepField(game, game.bottom);
  if (game.mode === 2) stepField(game, game.top);
  pruneTrails(game, now);
}

/**
 * Records a pointer position (in screen pixels), slices anything under it, and returns
 * what it hit.
 */
export function touchPoint(
  game: Game,
  pointerId: number,
  x: number,
  y: number,
  now: number,
): Hit[] {
  if (game.status !== "playing") return [];

  const trail = game.trails.get(pointerId) ?? [];
  trail.push({ x, y, time: now });
  game.trails.set(pointerId, trail);

  return sliceAt(game, x, y);
}

export function releasePointer(game: Game, pointerId: number): void {
  game.trails.delete(pointerId);
}

/**
 * In 2-player mode the screen is split at the midline. Each player's coordinates
 * are local to their own half, so touches are translated into that frame here.
 */
export function sliceAt(game: Game, x: number, y: number): Hit[] {
  if (game.status !== "playing") return [];

  const local = locate(game.mode, game.width, game.height, x, y);
  return sliceField(game, game[local.side], local.x, local.y);
}

/**
 * Puts a fruit at a point in one player's own frame, at rest. This is how a board is set up
 * for a test or a tool, without reaching into the field's arrays.
 */
export function placeFruit(game: Game, side: Side, name: FruitName, x: number, y: number): void {
  game[side].fruits.push({ kind: FRUIT_KINDS[name], x, y, vx: 0, vy: 0, rotation: 0, vRot: 0 });
}

export function createField(): Field {
  return {
    score: 0,
    lives: STARTING_LIVES,
    spawnTimer: 0,
    fruits: [],
    halves: [],
    particles: [],
    splatters: [],
  };
}

function between(game: Game, min: number, max: number): number {
  return min + game.random() * (max - min);
}

/**
 * The height of the space a player's fruit moves in. In 1-player mode that is the whole screen.
 * In 2-player mode each player has their own half, measured from the midline to their edge.
 */
function frameHeight(game: Game): number {
  return game.mode === 1 ? game.height : midline(game.height);
}

function spawnFruit(game: Game): Fruit {
  const { random, width } = game;
  const frame = frameHeight(game);
  const x = between(game, 100, width - 100);
  const kind = FRUIT_LIST[Math.floor(random() * FRUIT_LIST.length)];

  return {
    kind,
    x,
    // Fruit is launched from the player's own edge, so it comes up from the bottom of the screen.
    y: frame,
    // Fruit is lobbed toward the middle of the screen so it stays in reach.
    vx: (width / 2 - x) / 35 + (random() - 0.5) * 4,
    // The toss is capped so the arc never reaches past the midline into the other player's half.
    vy: -Math.min(random() * 4 + 13, Math.sqrt(2 * FRUIT_GRAVITY * frame * MAX_APEX_FRACTION)),
    rotation: 0,
    vRot: (random() - 0.5) * 0.08,
  };
}

function stepField(game: Game, field: Field): void {
  if (field.lives > 0) {
    field.spawnTimer++;
    const interval =
      SPAWN_INTERVAL_FRAMES -
      Math.min(MAX_SPAWN_SPEEDUP, Math.floor(field.score / POINTS_PER_SPEEDUP));
    if (field.spawnTimer > interval) {
      field.fruits.push(spawnFruit(game));
      field.spawnTimer = 0;
    }
  }

  const floor = frameHeight(game) + FRUIT_FLOOR_MARGIN;
  for (const fruit of field.fruits) {
    fruit.x += fruit.vx;
    fruit.y += fruit.vy;
    fruit.vy += FRUIT_GRAVITY;
    fruit.rotation += fruit.vRot;
  }
  field.fruits = field.fruits.filter(
    (fruit) => fruit.y <= floor && fruit.y >= -FRUIT_CEILING_MARGIN,
  );

  for (const half of field.halves) {
    half.x += half.vx;
    half.y += half.vy;
    half.vy += HALF_GRAVITY;
    half.rotation += half.vRot;
    half.alpha -= HALF_DECAY;
  }
  field.halves = field.halves.filter((half) => half.alpha > 0);

  for (const particle of field.particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += PARTICLE_GRAVITY;
    particle.alpha -= particle.decay;
  }
  field.particles = field.particles.filter((particle) => particle.alpha > 0);
}

function sliceField(game: Game, field: Field, x: number, y: number): Hit[] {
  if (field.lives <= 0) return [];

  const hits = field.fruits.filter(
    (fruit) => Math.hypot(fruit.x - x, fruit.y - y) < fruit.kind.radius + SLICE_PADDING,
  );
  if (hits.length === 0) return [];

  for (const fruit of hits) {
    if (fruit.kind.isBomb) {
      field.lives--;
      field.splatters.push(makeSplatter(game, fruit.x, fruit.y, BOMB_SPLATTER_COLOR));
      pushParticles(game, field, fruit.x, fruit.y, BOMB_PARTICLE_COLOR);
    } else {
      field.score += fruit.kind.points;
      field.halves.push(...makeHalves(fruit));
      field.splatters.push(makeSplatter(game, fruit.x, fruit.y, fruit.kind.juiceColor));
      pushParticles(game, field, fruit.x, fruit.y, fruit.kind.juiceColor);
    }
  }

  field.fruits = field.fruits.filter((fruit) => !hits.includes(fruit));
  checkGameOver(game);
  return hits.map((fruit) => (fruit.kind.isBomb ? "bomb" : "fruit"));
}

function checkGameOver(game: Game): void {
  const outOfLives =
    game.mode === 1 ? game.bottom.lives <= 0 : game.bottom.lives <= 0 && game.top.lives <= 0;

  if (outOfLives) game.status = "over";
}

function makeHalves(fruit: Fruit): FruitHalf[] {
  return [true, false].map((isLeft) => ({
    kind: fruit.kind,
    isLeft,
    x: fruit.x,
    y: fruit.y,
    vx: fruit.vx + (isLeft ? -HALF_SEPARATION : HALF_SEPARATION),
    vy: fruit.vy - 1,
    rotation: fruit.rotation,
    vRot: fruit.vRot + (isLeft ? -HALF_SPIN : HALF_SPIN),
    alpha: 1,
  }));
}

function makeSplatter(game: Game, x: number, y: number, color: string): Splatter {
  return { x, y, color, radius: between(game, 12, 32), alpha: SPLATTER_ALPHA };
}

function pushParticles(game: Game, field: Field, x: number, y: number, color: string): void {
  const { random } = game;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const particle: Particle = {
      x,
      y,
      color,
      vx: (random() - 0.5) * 10,
      vy: (random() - 0.5) * 10,
      alpha: 1,
      decay: random() * 0.03 + 0.02,
      radius: random() * 5 + 3,
    };
    field.particles.push(particle);
  }
}

function pruneTrails(game: Game, now: number): void {
  for (const [pointerId, trail] of game.trails) {
    while (trail.length > 0 && now - trail[0].time > TRAIL_LIFETIME_MS) trail.shift();
    if (trail.length === 0) game.trails.delete(pointerId);
  }
}
