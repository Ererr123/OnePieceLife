/**
 * Canon anchor years (Sea Circle calendar). Everything else is relative to these.
 * "Canon start" = Luffy sets out from Foosha Village (pre-timeskip; post-timeskip is 1524).
 *
 * Years follow The Library of Ohara's fan timeline, which derives them from
 * chapter/SBS statements ("N years ago"). They are inferences, not official dates.
 */
export const CANON_START_YEAR = 1522;
/** The crew reunites at Sabaody after the two-year timeskip; the Dressrosa and Wano arcs follow. */
export const POST_TIMESKIP_YEAR = 1524;

/** Default MC is 22 at canon start (Luffy is 17). */
export const DEFAULT_AGE_AT_CANON = 22;
export const DEFAULT_BIRTH_YEAR = CANON_START_YEAR - DEFAULT_AGE_AT_CANON; // 1500
export const DEFAULT_START_AGE = 6;

/** Robin is 8 at the Buster Call and 28 at canon start. */
export const ROBIN_BIRTH_YEAR = 1494;
export const OHARA_BUSTER_CALL_YEAR = 1502;
/** Robin's first bounty, issued after Ohara. */
export const ROBIN_FIRST_BOUNTY = 79_000_000;

/** Roger is executed in Loguetown: the year a default MC is born. */
export const ROGER_EXECUTION_YEAR = 1500;
/** Ace is born on Baterilla (Ch. 159: three years older than Luffy). */
export const ACE_BIRTH_YEAR = 1502;
/**
 * Amber Lead Syndrome kills by this age unless cured. Law, diagnosed at 10,
 * was given about three years to live.
 */
export const AMBER_LEAD_DEATH_AGE = 13;
/** Flevance's amber lead crisis and destruction (Law is 10). */
export const FLEVANCE_FALL_YEAR = 1508;
/** Fisher Tiger raids Mary Geoise and frees the slaves. */
export const FISHER_TIGER_RAID_YEAR = 1509;
/** Shanks loses his arm in Foosha Village (Luffy is 7). */
export const SHANKS_ARM_YEAR = 1512;
/** Doflamingo seizes Dressrosa from the Riku family (Ch. 745: 10 years before the Dressrosa arc). */
export const DRESSROSA_COUP_YEAR = 1514;
/**
 * Kozuki Oden is executed in Wano: 20 years before the Wano arc (Ch. 950: the
 * samurai speak of 20 years since). Before a default MC's life starts in 1506.
 */
export const ODEN_EXECUTION_YEAR = 1504;
/** Enel destroys Birka and conquers Skypiea. */
export const ENEL_SKYPIEA_YEAR = 1516;
/** Baroque Works' drought in Alabasta begins. */
export const ALABASTA_DROUGHT_YEAR = 1519;

/** Age a character born in `birthYear` is in `year`. */
export const ageIn = (year: number, birthYear = DEFAULT_BIRTH_YEAR) => year - birthYear;
