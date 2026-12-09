import {
  EYE_COLORS,
  formatHeight,
  HAIR_COLORS,
  HAIR_STYLES,
  heightRange,
  skinKind,
  skinOptions,
  type Option,
} from '../engine/appearance';
import type { Appearance, Gender, Race } from '../engine/types';
import { onArrowGroupKeyDown } from './a11y';

/** Pick a look: colour swatches, hairstyle chips and a height slider. Used at creation and on the character sheet. */
export function AppearanceEditor({
  race,
  gender,
  value,
  onChange,
}: {
  race: Race;
  gender: Gender;
  value: Appearance;
  onChange: (part: Partial<Appearance>) => void;
}) {
  const [lo, hi] = heightRange(race, gender);
  const kind = skinKind(race);
  const skinLabel = kind === 'fur' ? 'Fur' : kind === 'scales' ? 'Scales' : 'Skin';
  return (
    <div className="space-y-4">
      <Swatches label="Hair colour" options={HAIR_COLORS} value={value.hairColor} onChange={(v) => onChange({ hairColor: v })} />
      <Chips label="Hairstyle" options={HAIR_STYLES} value={value.hairStyle} onChange={(v) => onChange({ hairStyle: v })} />
      <Swatches label="Eyes" options={EYE_COLORS} value={value.eyeColor} onChange={(v) => onChange({ eyeColor: v })} />
      <Swatches label={skinLabel} options={skinOptions(race)} value={value.skin} onChange={(v) => onChange({ skin: v })} />
      <label className="block">
        <Heading label="Grown-up height" picked={formatHeight(value.adultHeight)} />
        <input
          type="range"
          className="mt-2 w-full accent-blood"
          min={lo}
          max={hi}
          step={hi - lo > 500 ? 10 : 1}
          value={value.adultHeight}
          onChange={(e) => onChange({ adultHeight: Number(e.target.value) })}
        />
        <span className="flex justify-between text-xs text-ink-soft">
          <span>{formatHeight(lo)}</span>
          <span>{formatHeight(hi)}</span>
        </span>
      </label>
    </div>
  );
}

function Heading({ label, picked }: { label: string; picked?: string }) {
  return (
    <span className="flex items-baseline gap-2 text-sm">
      <span className="font-semibold">{label}</span>
      {picked && <span className="text-ink-soft">{picked}</span>}
    </span>
  );
}

function Swatches({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (id: string) => void }) {
  return (
    <div>
      <Heading label={label} picked={options.find((o) => o.id === value)?.label} />
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label} onKeyDown={onArrowGroupKeyDown}>
        {options.map((o) => {
          const selected = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={o.label}
              title={o.label}
              onClick={() => onChange(o.id)}
              className={`h-8 w-8 rounded-full border-2 shadow-sm transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-straw ${
                selected ? 'border-blood ring-2 ring-straw ring-offset-1 ring-offset-parchment' : 'border-ink/30'
              }`}
              style={{ background: o.swatch }}
            />
          );
        })}
      </div>
    </div>
  );
}

function Chips({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (id: string) => void }) {
  return (
    <div>
      <Heading label={label} />
      <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={label} onKeyDown={onArrowGroupKeyDown}>
        {options.map((o) => {
          const selected = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.id)}
              className={`option px-2.5 py-1 text-xs ${selected ? 'option-selected font-semibold' : ''}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
