/**
 * Upsides (green, "+"), downsides (red, "−") and neutral notes (plain, "•")
 * for a creation option. A line that already starts with a sign, like
 * "+1 Agility" or "-1 Strength", keeps its own instead of getting a second.
 */
export function TraitList({
  advantages = [],
  drawbacks = [],
  notes = [],
}: {
  advantages?: readonly string[];
  drawbacks?: readonly string[];
  notes?: readonly string[];
}) {
  if (!advantages.length && !drawbacks.length && !notes.length) return null;
  return (
    <ul className="mt-2 space-y-0.5 text-xs">
      {notes.map((p) => (
        <li key={p} className="text-ink-soft">
          {withSign('•', p)}
        </li>
      ))}
      {advantages.map((p) => (
        <li key={p} className="text-moss">
          {withSign('+', p)}
        </li>
      ))}
      {drawbacks.map((p) => (
        <li key={p} className="text-blood">
          {withSign('−', p)}
        </li>
      ))}
    </ul>
  );
}

/**
 * "+ Breathes underwater", but "+1 Agility" and "−1 Strength" as they are.
 * Hyphens used as minus signs ("-20 health") become typographic minuses.
 */
export function withSign(sign: string, text: string): string {
  const t = text.replace(/(^|[\s(])-(\d)/g, '$1−$2');
  return /^[+−]\d/.test(t) ? t : `${sign} ${t}`;
}
