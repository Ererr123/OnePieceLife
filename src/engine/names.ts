/**
 * One Piece D. naming: the D. goes between family name and given name
 * ("Monkey Luffy" → "Monkey D. Luffy"). A single name becomes "D. Luffy".
 * The stored name is left untouched; this is only for display.
 */
export function displayName(name: string, willOfD: boolean): string {
  if (!willOfD) return name;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return `D. ${parts[0]}`;
  return `${parts[0]} D. ${parts.slice(1).join(' ')}`;
}

/**
 * The stored name, family name first as in One Piece ("Monkey" + "Luffy" →
 * "Monkey Luffy"). The family name is one word so the D. lands after it.
 */
export function fullName(first: string, last: string): string {
  return `${last.trim().replace(/\s+/g, '')} ${first.trim().replace(/\s+/g, ' ')}`.trim();
}

/** True when a name has both a family name and a given name. */
export function hasFirstAndLastName(name: string): boolean {
  return name.trim().split(/\s+/).length >= 2;
}
