import type { Beat, EventSource, Scene } from '../content/loader';
import type { Outcome } from '../content/schema';
import { checkConditions } from '../engine/conditions';
import { openingFor } from '../engine/life';
import type { Content } from '../content/loader';
import type { GameState } from '../engine/types';
import { explainConditions } from './analysis';
import { ChoiceView } from './EventDetail';
import { Badge, Pass, SourceLink } from './util';

/** Where a scene flows after `beat` when a choice has no `next:` (ignoring conditions, which may skip beats). */
function flowAfter(scene: Scene, beat: Beat): Beat | undefined {
  return scene.beats.slice(scene.beats.indexOf(beat) + 1).find((b) => !b.branch);
}

/** A whole scene: its beats in order, each checked against the test character. */
export function SceneDetail({
  scene,
  content,
  source,
  state,
  onPlay,
}: {
  scene: Scene;
  content: Content;
  source?: EventSource;
  state: GameState | null;
  onPlay: () => void;
}) {
  const conditions = state ? explainConditions(state, scene.conditions) : [];
  const opening = state && scene.kind === 'opening' ? openingFor(state, content) : undefined;
  const plays = !!state && (scene.kind === 'opening' ? opening?.id === scene.id : scene.beats.some((b) => checkConditions(state, b.conditions)));

  const goesTo = (beat: Beat) => (o: Outcome) => {
    if (scene.kind === 'overlay') return 'back to the opening';
    if (o.next) return `jumps to “${content.beats.get(o.next)?.title ?? o.next}”`;
    const next = flowAfter(scene, beat);
    return next ? `next beat: “${next.title}”` : null;
  };

  return (
    <article className="space-y-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="font-display text-3xl font-bold">{scene.title}</h2>
          <button type="button" className="btn-primary px-4" onClick={onPlay} disabled={!state}>
            ▶ Play scene
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <code className="text-xs">{scene.id}</code>
          {source && <SourceLink source={source} />}
          <Badge tone="story">{scene.kind}</Badge>
          <Badge>{scene.beats.length} beats</Badge>
        </div>
      </header>

      <section className={`rounded border p-3 text-sm ${plays ? 'border-moss/60 bg-moss/10' : 'border-blood/40 bg-blood/5'}`}>
        <p className="font-semibold">
          {!state
            ? 'Fix the test character to check this scene.'
            : scene.kind === 'overlay'
              ? plays
                ? '✓ Some of these beats play in the test character’s opening'
                : '✗ None of these beats fit the test character'
              : plays
                ? '✓ This is the test character’s opening'
                : opening
                  ? `✗ The test character gets “${opening.title}” instead`
                  : '✗ Not the test character’s opening'}
        </p>
        {conditions.map((c, i) => (
          <p key={i}>
            <Pass ok={c.ok} /> {c.label}
          </p>
        ))}
        <p className="mt-1 text-xs text-ink-soft">
          {scene.kind === 'opening'
            ? 'Plays when a life begins. Each choice flows on to the next beat unless it says “next:”; beats whose “when” fails are skipped. Overlays play after the first beat.'
            : 'Overlay: after the first beat of any opening, each beat here whose “when” passes plays once, in order.'}
          {' '}“▶ Play scene” ignores the scene’s own conditions.
        </p>
      </section>

      <ol className="space-y-4">
        {scene.beats.map((b, i) => {
          const when = state ? explainConditions(state, b.conditions) : [];
          return (
            <li key={b.id} className="space-y-2 rounded border border-ink/15 p-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-xs text-ink-soft">{i + 1}.</span>
                <h3 className="font-display text-xl font-bold">{b.title}</h3>
                {b.branch && <Badge>branch</Badge>}
              </div>
              {when.length > 0 && (
                <ul className="text-xs">
                  <li className="text-ink-soft">Only when:</li>
                  {when.map((c, j) => (
                    <li key={j}>
                      <Pass ok={c.ok} /> {c.label}
                    </li>
                  ))}
                </ul>
              )}
              <p className="leading-relaxed whitespace-pre-line">{b.text}</p>
              {b.choices?.map((c, j) => <ChoiceView key={j} choice={c} state={state} goesTo={goesTo(b)} />)}
            </li>
          );
        })}
      </ol>
    </article>
  );
}
