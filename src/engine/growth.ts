/**
 * Where power comes from (docs/design/15-growth.md): training regimens and
 * momentum, teachers, and fights that teach more the stronger the opponent.
 * Combat rating and power tiers are from docs/design/14-power-benchmarks.md.
 */
import { pushLog } from './log';
import type { Rng } from './rng';
import { addTraining, gainXp, levelForXp, modifier, STAT_MAX, trainingWall } from './stats';
import { STAT_KEYS, type Character, type GameState, type Region, type StatKey, type Teacher } from './types';

/** The four scores a fight is decided by. */
export const COMBAT_STATS = ['strength', 'agility', 'endurance', 'willpower'] as const satisfies readonly StatKey[];
export type CombatStat = (typeof COMBAT_STATS)[number];

export function isCombatStat(stat: StatKey): stat is CombatStat {
  return (COMBAT_STATS as readonly StatKey[]).includes(stat);
}

// ── Regimens ─────────────────────────────────────────────────────

/** Each regimen trains its own score fully and this second one at PARTNER_SHARE. */
export const REGIMEN_PARTNER: Record<StatKey, StatKey> = {
  strength: 'endurance',
  agility: 'strength',
  endurance: 'willpower',
  willpower: 'endurance',
  intellect: 'willpower',
  charisma: 'intellect',
};
export const PARTNER_SHARE = 0.5;

// ── Momentum ─────────────────────────────────────────────────────

/** Months in a row on the same regimen, and the bonus they bring (highest first). */
export const MOMENTUM_STEPS = [
  { months: 12, bonus: 0.3 },
  { months: 6, bonus: 0.2 },
  { months: 3, bonus: 0.1 },
] as const;

export function momentumBonus(months: number): number {
  return MOMENTUM_STEPS.find((s) => months >= s.months)?.bonus ?? 0;
}

/** Missing a month drops momentum one step (12+ → 6, 6–11 → 3, otherwise 0), not to nothing. */
export function momentumAfterMiss(months: number): number {
  const i = MOMENTUM_STEPS.findIndex((s) => months >= s.months);
  return i === -1 || i === MOMENTUM_STEPS.length - 1 ? 0 : MOMENTUM_STEPS[i + 1]!.months;
}

/** Mutates a draft: one more month for each regimen trained this month, one step down for the rest. */
export function updateMomentum(ch: Character, trained: ReadonlySet<StatKey>): void {
  for (const k of STAT_KEYS) ch.momentum[k] = trained.has(k) ? ch.momentum[k] + 1 : momentumAfterMiss(ch.momentum[k]);
}

/** Above this morale you're inspired: training gets INSPIRED_BONUS more. */
export const INSPIRED_MORALE = 75;
export const INSPIRED_BONUS = 0.1;

// ── Teachers ─────────────────────────────────────────────────────

/**
 * How much a teacher multiplies training in the combat scores. A dojo doesn't:
 * what it gives you is sparring partners (as Zoro had at Shimotsuki). Masters
 * and legends (Phase 7, through people) still do.
 */
export const TEACHER_MULTIPLIER: Record<Teacher, number> = { self: 1, dojo: 1, master: 2, legend: 2.5 };

export const TEACHER_LABELS: Record<Teacher, string> = {
  self: 'On your own',
  dojo: 'A local dojo',
  master: 'A master',
  legend: 'A legend',
};

/**
 * The strongest sparring partner each teacher offers. A dojo's best is a
 * strong East Blue fighter: past that, a dojo has nothing left to teach in a fight.
 */
export const TEACHER_RATING: Record<Teacher, number> = { self: 0, dojo: 30, master: 60, legend: 95 };

/** Multiplier on a slot of training for `stat`, done as part of `regimen`'s drills. */
export function trainingMultiplier(ch: Character, stat: StatKey, regimen: StatKey): number {
  const teacher = isCombatStat(stat) ? TEACHER_MULTIPLIER[ch.teacher] : 1;
  const bonus = momentumBonus(ch.momentum[regimen]) + (ch.morale > INSPIRED_MORALE ? INSPIRED_BONUS : 0);
  return teacher * (1 + bonus);
}

// ── Combat rating ────────────────────────────────────────────────

/**
 * How dangerous you are: the four combat modifiers plus half your level.
 * Haki, styles and fruit mastery join the sum with Phase 8.
 */
export function combatRating(ch: Character): number {
  const stats = COMBAT_STATS.reduce((sum, k) => sum + modifier(ch.stats[k]), 0);
  return Math.max(0, Math.floor(stats + levelForXp(ch.xp) / 2));
}

export const POWER_TIERS = [
  { min: 0, name: 'Civilian' },
  { min: 5, name: 'Thug' },
  { min: 15, name: 'East Blue captain' },
  { min: 25, name: 'Paradise rookie' },
  { min: 38, name: 'Supernova' },
  { min: 52, name: 'New World veteran' },
  { min: 66, name: 'Elite' },
  { min: 75, name: 'Emperor / Admiral' },
  { min: 98, name: 'Peak' },
] as const;

export function powerTier(rating: number): { tier: number; name: string } {
  let tier = 0;
  POWER_TIERS.forEach((t, i) => {
    if (rating >= t.min) tier = i;
  });
  return { tier, name: POWER_TIERS[tier]!.name };
}

// ── Fights ───────────────────────────────────────────────────────

/** Real danger teaches more (docs/design/08-power.md#stakes). */
export const STAKES = { spar: 0.5, brawl: 1, battle: 1.25, deathmatch: 1.5 } as const;
export type Stakes = keyof typeof STAKES;

/** [gap, factor] points, gap = opponent's rating − yours; straight lines between. */
const FACTOR_POINTS: [number, number][] = [
  [-15, 0],
  [-10, 0.3],
  [-5, 1],
  [0, 2],
  [5, 3],
  [10, 4],
];

/** How much a fight teaches: nothing against the far weaker, ×4 against the far stronger. */
export function opponentFactor(gap: number): number {
  if (gap <= FACTOR_POINTS[0]![0]) return 0;
  const last = FACTOR_POINTS.at(-1)!;
  if (gap >= last[0]) return last[1];
  for (let i = 1; i < FACTOR_POINTS.length; i++) {
    const [b, fb] = FACTOR_POINTS[i]!;
    if (gap <= b) {
      const [a, fa] = FACTOR_POINTS[i - 1]!;
      return fa + ((fb - fa) * (gap - a)) / (b - a);
    }
  }
  return last[1];
}

/** Progress to each combat score per fight at factor 1, and XP. */
export const FIGHT_PROGRESS = 6;
export const FIGHT_XP = 40;
/** Until fighting styles exist (Phase 8), a fight works the whole body. */
export const FIGHT_WEIGHTS: Record<CombatStat, number> = { strength: 1, agility: 1, endurance: 1, willpower: 0.5 };
/**
 * Under 12, fights are a child's scraps and dojo games: half the progress and
 * a tenth of the XP, so a dojo kid isn't a high level by 12.
 */
export const CHILD_FIGHT_PROGRESS = 0.5;
export const CHILD_FIGHT_XP = 0.1;
/** Only a fight teaching at least this much (an opponent as strong as you) can go past the training wall. */
export const PAST_WALL_FACTOR = 2;

/**
 * Past the wall, each point needs a tougher opponent: you only grow as strong
 * as the people you fight. A 26 takes a New World veteran; a 30 takes trading
 * blows with a legend (Garp, Whitebeard and Roger are rated 101). Bodies like
 * that exist only in those tiers (docs/design/14-power-benchmarks.md).
 */
export const PAST_WALL_GATES: Record<number, number> = { 26: 52, 27: 66, 28: 75, 29: 86, 30: 98 };

/** The highest a fight against `opponent` can take a score whose training wall is `wall`. */
export function fightCeiling(wall: number, opponent: number): number {
  let cap = wall;
  while (cap < STAT_MAX && opponent >= (PAST_WALL_GATES[cap + 1] ?? 0)) cap++;
  return cap;
}

/** Chance to win against an opponent `gap` stronger than you. */
export function winChance(gap: number): number {
  return Math.min(0.95, Math.max(0.05, 1 / (1 + Math.exp(gap / 4))));
}

export interface FightGrowth {
  factor: number;
  xp: number;
  /** Scores that went up. */
  raised: StatKey[];
}

/** Mutates a draft: what a fight against `opponent` (a combat rating) teaches. */
export function growFromFight(state: GameState, opponent: number, stakes: Stakes): FightGrowth {
  const ch = state.character;
  const factor = opponentFactor(opponent - combatRating(ch));
  const child = ch.age < 12;
  const scale = factor * STAKES[stakes] * (child ? CHILD_FIGHT_PROGRESS : 1);
  const raised: StatKey[] = [];
  for (const k of COMBAT_STATS) {
    const wall = trainingWall(ch, k);
    const cap = factor >= PAST_WALL_FACTOR ? fightCeiling(wall, opponent) : wall;
    if (addTraining(ch, k, Math.round(FIGHT_PROGRESS * scale * FIGHT_WEIGHTS[k]), cap) > 0) {
      raised.push(k);
      if (ch.stats[k] > wall) {
        pushLog(state, {
          text: `Fighting someone this strong pushes your ${STAT_LABEL[k]} to ${ch.stats[k]}, past anything drills could do.`,
          tone: 'good',
        });
      }
    }
  }
  const xp = Math.round(FIGHT_XP * factor * STAKES[stakes] * (child ? CHILD_FIGHT_XP : 1));
  gainXp(state, xp);
  return { factor, xp, raised };
}

const STAT_LABEL: Record<CombatStat, string> = {
  strength: 'Strength',
  agility: 'Agility',
  endurance: 'Endurance',
  willpower: 'Willpower',
};

/**
 * The toughest street fighter around (a combat rating). East Blue runs out of
 * worthy opponents early, which is the push to leave once travel exists (Phase 2).
 */
export const STREET_DANGER: Record<Region, number> = {
  east_blue: 30,
  west_blue: 35,
  north_blue: 35,
  south_blue: 35,
  sky_island: 45,
  calm_belt: 45,
  paradise: 55,
  fishman_island: 60,
  red_line: 70,
  new_world: 90,
};

/** A bad beating puts you to bed for a month. */
export const BAD_INJURY = 15;
/** Turns in bed after collapsing or a bad injury: about a month. */
export const BEDRIDDEN_TURNS = 2;

export interface FightResult {
  won: boolean;
  opponent: number;
  growth: FightGrowth;
  injury: number;
}

function injure(state: GameState, damage: number, what: string): void {
  const ch = state.character;
  ch.health = Math.max(0, ch.health - damage);
  const bad = damage >= BAD_INJURY;
  if (bad && ch.health > 0) ch.bedridden = Math.max(ch.bedridden, BEDRIDDEN_TURNS);
  pushLog(state, {
    text: `${what} (−${damage} health).${bad && ch.health > 0 ? ' You will spend the next month recovering.' : ''}`,
    tone: 'bad',
  });
}

/** Mutates a draft: two weeks of back-alley brawls for money, against whoever's around. */
export function streetFight(state: GameState, rng: Rng): FightResult {
  const ch = state.character;
  const you = combatRating(ch);
  const opponent = Math.max(1, Math.min(STREET_DANGER[ch.region], you + rng.int(-6, 8)));
  const gap = opponent - you;
  const won = rng.chance(winChance(gap));
  const growth = growFromFight(state, opponent, 'brawl');
  if (won) {
    // A purse: the tougher the opponent, the bigger the bets.
    ch.berries += Math.round(rng.int(5, 20) * (1 + opponent / 10)) * 100;
    ch.fights.won += 1;
  } else {
    ch.fights.lost += 1;
  }
  let injury = 0;
  if (rng.chance(won ? 0.1 : 0.3 + 0.02 * Math.max(0, gap))) {
    injury = rng.int(5, 12) + (won ? 0 : Math.max(0, gap));
    injure(state, injury, won ? 'You win a street fight, but not cleanly' : 'You lose a street fight badly');
  }
  return { won, opponent, growth, injury };
}

/** Mutates a draft: sparring with your teacher's students, a little stronger than you, up to the teacher's level. */
export function spar(state: GameState, rng: Rng): FightResult {
  const ch = state.character;
  const you = combatRating(ch);
  const opponent = Math.max(1, Math.min(TEACHER_RATING[ch.teacher], you + rng.int(0, 6)));
  const won = rng.chance(winChance(opponent - you));
  const growth = growFromFight(state, opponent, 'spar');
  let injury = 0;
  if (rng.chance(0.05)) {
    injury = rng.int(3, 6);
    injure(state, injury, 'A sparring match gets out of hand');
  }
  return { won, opponent, growth, injury };
}
