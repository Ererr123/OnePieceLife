import { z } from 'zod';
import { FRUIT_TYPES } from './devilFruits';
import { FACTIONS, GENDERS, RACES, REGIONS, STAT_KEYS } from '../engine/types';

const statKey = z.enum(STAT_KEYS);
const flagValue = z.union([z.boolean(), z.number(), z.string()]);
const range = z.object({ min: z.number().optional(), max: z.number().optional() }).strict();

/** Structured (not string-expression) conditions: safe and schema-checked. */
export const conditionsSchema = z
  .object({
    age: range.optional(),
    year: range.optional(),
    region: z.array(z.enum(REGIONS)).optional(),
    birthplace: z.array(z.string()).optional(),
    race: z.array(z.enum(RACES)).optional(),
    gender: z.enum(GENDERS).optional(),
    /** true = only D. carriers, false = only non-carriers. */
    willOfD: z.boolean().optional(),
    stats: z.partialRecord(statKey, range).optional(),
    bounty: range.optional(),
    berries: range.optional(),
    flags: z.record(z.string(), flagValue).optional(),
    notFlags: z.array(z.string()).optional(),
    worldFlags: z.record(z.string(), flagValue).optional(),
    notWorldFlags: z.array(z.string()).optional(),
    hasDevilFruit: z.boolean().optional(),
    /** Past-life ids (content/pastLives.ts). */
    pastLife: z.array(z.string()).optional(),
    /** Whether you carry any uneaten fruit. */
    holdsFruit: z.boolean().optional(),
    /** Fruit ids from content/devilFruits.ts. */
    devilFruit: z.array(z.string()).optional(),
    fruitType: z.array(z.enum(FRUIT_TYPES)).optional(),
  })
  .strict();

export const effectsSchema = z
  .object({
    stats: z.partialRecord(statKey, z.number()).optional(),
    health: z.number().optional(),
    berries: z.number().optional(),
    bounty: z.number().optional(),
    reputation: z.partialRecord(z.enum(FACTIONS), z.number()).optional(),
    flags: z.record(z.string(), flagValue).optional(),
    worldFlags: z.record(z.string(), flagValue).optional(),
    /** Experience (levels up, grants Ability Score Improvements). */
    xp: z.number().int().nonnegative().optional(),
    /**
     * Get this fruit (an id from content/devilFruits.ts): eaten if you have
     * none yet, otherwise carried (you can't eat a second one).
     */
    devilFruit: z.string().optional(),
    /** Carry this fruit without eating it. */
    holdFruit: z.string().optional(),
    /** Hand over the first fruit you carry (e.g. a gift to a friend). */
    giveAwayFruit: z.literal(true).optional(),
    death: z.string().optional(),
  })
  .strict();

export const outcomeSchema = z
  .object({
    text: z.string(),
    effects: effectsSchema.optional(),
  })
  .strict();

export const choiceSchema = z
  .object({
    text: z.string(),
    /** Choice is only shown when these pass. */
    requires: conditionsSchema.optional(),
    /** Plain outcome, used when there is no check. */
    result: outcomeSchema.optional(),
    /**
     * Ability check: d20 + modifier vs DC (5 very easy, 10 easy, 15 medium,
     * 20 hard, 25 very hard, 30 nearly impossible).
     */
    check: z
      .object({
        stat: statKey,
        dc: z.number().int(),
        /** Roll twice, keep the higher, when these pass. */
        advantage: conditionsSchema.optional(),
        /** Roll twice, keep the lower, when these pass. */
        disadvantage: conditionsSchema.optional(),
        success: outcomeSchema,
        failure: outcomeSchema,
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((c) => Boolean(c.result) !== Boolean(c.check), {
    message: 'a choice needs exactly one of `result` or `check`',
  });

export const eventSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/, 'ids are snake_case'),
    title: z.string(),
    text: z.string(),
    tone: z.enum(['normal', 'good', 'bad', 'story']).optional(),
    weight: z.number().nonnegative().default(10),
    /** Fire at most once per life. */
    once: z.boolean().default(false),
    /** Minimum years between repeats. */
    cooldown: z.number().int().nonnegative().default(0),
    /** Story events fire ahead of random ones when eligible. */
    priority: z.boolean().default(false),
    conditions: conditionsSchema.optional(),
    /** Applied immediately for choiceless events. */
    effects: effectsSchema.optional(),
    choices: z.array(choiceSchema).optional(),
  })
  .strict();

export const eventFileSchema = z.array(eventSchema);

export type Conditions = z.infer<typeof conditionsSchema>;
export type Effects = z.infer<typeof effectsSchema>;
export type Outcome = z.infer<typeof outcomeSchema>;
export type Choice = z.infer<typeof choiceSchema>;
export type GameEvent = z.infer<typeof eventSchema>;
