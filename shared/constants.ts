// Nest Run - shared tuning. Units: metres, seconds (timers in ms where noted). Y up, X east, Z south.

export const GAME_TITLE = "Nest Run";
export const GAME_CREDIT = "Made by Adarsh Birla";

export const TICK_HZ = 20;
export const TICK_DT = 1 / TICK_HZ; // seconds per simulation step
export const TICK_MS = 1000 / TICK_HZ;
export const SNAPSHOT_EVERY_TICKS = 2; // 10 Hz snapshots
export const MAX_CATCHUP_STEPS = 5;
export const INTERP_DELAY_MS = 100;

export const MAX_PLAYERS = 10;
export const RECONNECT_GRACE_MS = 60_000;
export const ROOM_SLUG_BYTES = 9; // -> 12 base64url chars

export const WORLD = { minX: -64, maxX: 64, minZ: -72, maxZ: 72 };
export const SAFE_Z = 28; // blue-gate safe boundary: guardians never enter z >= SAFE_Z
export const GUARDIAN_MAX_Z = SAFE_Z - 1.2;

// Player movement
export const PLAYER_RADIUS = 0.35;
export const WALK_SPEED = 3.6;
export const SPRINT_SPEED = 6.0;
export const CROUCH_SPEED = 2.0;
export const CARRY_MULT = 0.88;
export const WATER_MULT = 0.62;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 20; // per second while sprinting
export const STAMINA_REGEN = 12; // per second
export const STAMINA_REGEN_DELAY = 1.0; // seconds after sprinting stops

// Actions
export const CLAIM_RANGE = 1.8;
export const ACTION_COOLDOWN_MS = 150;
export const INPUT_MAX_PER_SEC = 32;
export const INPUT_QUEUE_MAX = 8;
export const INPUT_STALE_MS = 250;

// Catches & eggs
export const STUMBLE_MS = 800;
export const IMMUNITY_MS = 3000;
export const DROPPED_AVAILABLE_MS = 1000;
export const DROPPED_EXPIRE_MS = 20_000;

// Economy
export const INCOME_PERIOD_MS = 10_000;
export const PEN_BASE_SLOTS = 3;
export const PEN_MAX_SLOTS = 6;
export const SLOT_UPGRADE_COSTS = [35, 70, 120]; // 3->4, 4->5, 5->6
export const TRAIN_COSTS = [0, 6, 15, 30]; // level 0->1 is the free starter session
export const TRAIN_STEP = 0.25; // m/s sprint bonus per level
export const TRAIN_MAX_LEVEL = 4; // +1 m/s
export const TRAIN_SESSION_MS = 3000;

// Marked (speckled) egg event
export const MARKED_PERIOD_MS = 6 * 60_000;
export const MARKED_VISIBLE_MS = 60_000;

export type Species = "goose" | "turkey" | "ostrich";
export const SPECIES: Species[] = ["goose", "turkey", "ostrich"];

export interface SpeciesDef {
  label: string;
  center: [number, number];
  nests: number;
  respawnMs: number;
  hatchMs: number;
  income: number; // coins per INCOME_PERIOD_MS
  sightRange: number;
  chaseSpeed: number;
  patrolSpeed: number;
  homeRadius: number;
  leash: number; // max distance from home centre during a chase
  bodyRadius: number;
  tell: string;
}

export const SPECIES_DEF: Record<Species, SpeciesDef> = {
  goose: {
    label: "Goose", center: [0, 10], nests: 8, respawnMs: 6000, hatchMs: 5000, income: 2,
    sightRange: 10, chaseSpeed: 4.8, patrolSpeed: 1.1, homeRadius: 7, leash: 15, bodyRadius: 0.4,
    tell: "Neck rises, hiss, short charge. Reeds block sight.",
  },
  turkey: {
    label: "Turkey", center: [-33, -15], nests: 5, respawnMs: 10_000, hatchMs: 9000, income: 5,
    sightRange: 13, chaseSpeed: 5.6, patrolSpeed: 1.3, homeRadius: 8, leash: 17, bodyRadius: 0.45,
    tell: "Tail fans open before a rush. Tree rows offer cover.",
  },
  ostrich: {
    label: "Ostrich", center: [23, -44], nests: 3, respawnMs: 18_000, hatchMs: 15_000, income: 12,
    sightRange: 17, chaseSpeed: 6.4, patrolSpeed: 1.7, homeRadius: 9, leash: 20, bodyRadius: 0.55,
    tell: "Looks over the grass, stamps, then accelerates. Dodge behind solid feed bins.",
  },
};

// Guardian AI
export const SIGHT_CONE_DEG = 105;
export const NOTICE_MS = 300;
export const WARN_MS = 900;
export const SEARCH_MS = 3000;
export const LOSE_SIGHT_MS = 700;
export const GRAVEL_NOISE_RANGE = 7;
export const CROUCH_SIGHT_MULT = 0.6;
export const CATCH_DIST = 0.95;
export const RETARGET_MARGIN = 3.0; // hysteresis: a new target must be this much closer
export const ALARM_RADIUS = 16;

export const SEAT_COLORS = [
  "#2f6fd6", "#d6562f", "#2fa36b", "#c9a227", "#8a4fd0",
  "#d04f8a", "#2fb3c2", "#7a8b2f", "#b5652a", "#5a6a7a",
];
export const PEN_SYMBOLS = ["●", "▲", "★", "◆", "■", "✚", "☾", "♥", "⬣", "✿"];
