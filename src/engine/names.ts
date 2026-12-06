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
