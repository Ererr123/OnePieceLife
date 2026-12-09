import { useMemo, useState } from 'react';
import { buildContentReport, formatProblem, rawEventFiles } from '../content/loader';
import { checkConditions } from '../engine/conditions';
import { forceEvent, forceScene, openingFor } from '../engine/life';
import type { GameState } from '../engine/types';
import { blockers, summarizeConditions } from './analysis';
import { CoveragePanel } from './CoveragePanel';
import { EventDetail } from './EventDetail';
import { PlayPanel } from './PlayPanel';
import { SCENE_TEMPLATE, TEMPLATE } from './templates';
import { SceneDetail } from './SceneDetail';
import { TestCharacterForm } from './TestCharacterForm';
import { buildTestState, DEFAULT_SETUP, type TestSetup } from './testCharacter';
import { Badge, SourceLink, useStored } from './util';

/**
 * Event Workshop (dev server only, at /#workshop): browse every event, see
 * content errors live, check events against a test character, play any event,
 * and find gaps in coverage. Content files reload as you save them.
 */
export default function Workshop() {
  // Rebuilt whenever an event file changes (Vite hot-reloads the loader).
  const report = useMemo(() => buildContentReport(rawEventFiles), [rawEventFiles]);
  const { content, problems } = report;

  const [tab, setTab] = useStored<'events' | 'coverage'>('tab', 'events');
  const [query, setQuery] = useStored('query', '');
  const [fileFilter, setFileFilter] = useStored('file', '');
  const [onlyFiring, setOnlyFiring] = useStored('onlyFiring', false);
  const [selectedId, setSelectedId] = useStored<string | null>('selected', null);
  const [setup, setSetup] = useStored<TestSetup>('setup', DEFAULT_SETUP, (s) => ({ ...DEFAULT_SETUP, ...s }));
  const [playing, setPlaying] = useState<string | null>(null);
  const [copied, setCopied] = useState<'event' | 'scene' | null>(null);

  const { state, setupError } = useMemo((): { state: GameState | null; setupError: string | null } => {
    try {
      return { state: buildTestState(setup), setupError: null };
    } catch (e) {
      return { state: null, setupError: e instanceof Error ? e.message : String(e) };
    }
  }, [setup]);

  const files = useMemo(() => [...new Set([...content.sources.values()].map((s) => s.file))].sort(), [content]);

  const canFire = (id: string) => {
    const scene = content.scenesById.get(id);
    if (scene) {
      if (!state) return false;
      return scene.kind === 'opening'
        ? openingFor(state, content)?.id === scene.id
        : scene.beats.some((b) => checkConditions(state, b.conditions));
    }
    const e = content.eventsById.get(id)!;
    return !!state && checkConditions(state, e.conditions) && blockers(state, e).length === 0;
  };

  const q = query.trim().toLowerCase();
  const scenes = content.scenes.filter((sc) => {
    if (fileFilter && content.sources.get(sc.id)?.file !== fileFilter) return false;
    if (onlyFiring && !canFire(sc.id)) return false;
    if (!q) return true;
    return [sc.id, sc.title, summarizeConditions(sc.conditions), ...sc.beats.flatMap((b) => [b.title, b.text, ...(b.choices ?? []).map((c) => c.text)])]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
  const list = content.events.filter((e) => {
    if (fileFilter && content.sources.get(e.id)?.file !== fileFilter) return false;
    if (onlyFiring && !canFire(e.id)) return false;
    if (!q) return true;
    return [e.id, e.title, e.text, summarizeConditions(e.conditions), ...(e.choices ?? []).map((c) => c.text)]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const selectedScene = (selectedId && content.scenesById.get(selectedId)) || null;
  const selected = (!selectedScene && selectedId && !content.beats.has(selectedId) && content.eventsById.get(selectedId)) || null;
  const playingScene = playing ? content.scenesById.get(playing) : undefined;
  const playingEvent = playing && !playingScene ? content.eventsById.get(playing) : undefined;

  const copyTemplate = async (kind: 'event' | 'scene') => {
    await navigator.clipboard.writeText(kind === 'event' ? TEMPLATE : SCENE_TEMPLATE);
    setCopied(kind);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-3 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="logo text-4xl">Event Workshop</h1>
          <p className="text-sm text-parchment/80">
            {content.scenes.length} scenes and {content.events.length} events in {files.length} file(s) · edit files in{' '}
            <code>src/content/events/</code> and
            this page updates when you save
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={tab === 'events' ? 'btn-primary px-4' : 'btn'} onClick={() => setTab('events')}>
            Events
          </button>
          <button className={tab === 'coverage' ? 'btn-primary px-4' : 'btn'} onClick={() => setTab('coverage')}>
            Coverage
          </button>
          <button className="btn" onClick={() => void copyTemplate('event')}>
            {copied === 'event' ? '✓ Copied' : 'Copy new-event template'}
          </button>
          <button className="btn" onClick={() => void copyTemplate('scene')}>
            {copied === 'scene' ? '✓ Copied' : 'Copy new-scene template'}
          </button>
          <a className="btn" href="#">
            ← Back to game
          </a>
        </div>
      </header>

      {problems.length > 0 && (
        <section role="alert" className="panel border-2 border-blood p-4">
          <h2 className="font-display text-xl font-bold text-blood">
            {problems.length} problem{problems.length === 1 ? '' : 's'} in the event files
          </h2>
          <p className="text-xs text-ink-soft">
            These events are left out of the game until fixed. The tests and the published build refuse to run with any of
            these.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {problems.map((p, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-2">
                <SourceLink source={{ file: p.file, line: p.line }} />
                {p.eventId && <code className="text-xs">{p.eventId}</code>}
                <span>{p.message}</span>
                <span className="sr-only">{formatProblem(p)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'coverage' ? (
        <CoveragePanel
          content={content}
          onSelect={(id) => {
            setSelectedId(id);
            setTab('events');
          }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[20rem_1fr] xl:grid-cols-[20rem_1fr_19rem]">
          <aside className="panel flex max-h-[85vh] flex-col gap-2 p-3">
            <input
              type="search"
              className="rounded border border-ink/30 bg-white/70 px-2 py-1 text-sm"
              placeholder="Search title, text, id, choices…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="flex gap-2 text-xs">
              <select className="flex-1 rounded border border-ink/30 bg-white/70 px-1 py-1" value={fileFilter} onChange={(e) => setFileFilter(e.target.value)}>
                <option value="">All files</option>
                {files.map((f) => (
                  <option key={f} value={f}>
                    {f.replace(/^\.\/events\//, '')}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1" title="Only events that can fire for the test character this year">
                <input type="checkbox" checked={onlyFiring} onChange={(e) => setOnlyFiring(e.target.checked)} />
                Can fire
              </label>
            </div>
            <p className="text-xs text-ink-soft">
              {scenes.length + list.length} of {content.scenes.length + content.events.length}
            </p>
            <ul className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
              {scenes.map((sc) => (
                <li key={sc.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(sc.id)}
                    className={`option w-full p-2 text-left ${selectedScene?.id === sc.id ? 'option-selected' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{sc.title}</span>
                      <span className={`text-xs ${canFire(sc.id) ? 'text-moss' : 'text-ink-soft/50'}`} title={canFire(sc.id) ? 'Plays for the test character' : 'Not for the test character'}>
                        ●
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-ink-soft">{summarizeConditions(sc.conditions)}</div>
                    <div className="mt-0.5 flex gap-1">
                      <Badge tone="story">{sc.kind}</Badge>
                      <Badge>{sc.beats.length} beats</Badge>
                    </div>
                  </button>
                </li>
              ))}
              {list.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                    className={`option w-full p-2 text-left ${selected?.id === e.id ? 'option-selected' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold">{e.title}</span>
                      <span className={`text-xs ${canFire(e.id) ? 'text-moss' : 'text-ink-soft/50'}`} title={canFire(e.id) ? 'Can fire for the test character' : 'Not for the test character'}>
                        ●
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-ink-soft">{summarizeConditions(e.conditions)}</div>
                    <div className="mt-0.5 flex gap-1">
                      {e.tone === 'story' && <Badge tone="story">story</Badge>}
                      {e.once && <Badge>once</Badge>}
                      <Badge>{e.choices?.length ? `${e.choices.length} choices` : 'no choices'}</Badge>
                    </div>
                  </button>
                </li>
              ))}
              {scenes.length + list.length === 0 && <li className="p-2 text-sm text-ink-soft">Nothing matches.</li>}
            </ul>
          </aside>

          <main className="panel min-h-[60vh] p-5">
            {selectedScene ? (
              <SceneDetail
                scene={selectedScene}
                content={content}
                source={content.sources.get(selectedScene.id)}
                state={state}
                onPlay={() => setPlaying(selectedScene.id)}
              />
            ) : selected ? (
              <EventDetail event={selected} source={content.sources.get(selected.id)} state={state} onPlay={() => setPlaying(selected.id)} />
            ) : (
              <div className="space-y-2 text-ink-soft">
                <p className="font-display text-2xl text-ink">Pick an event</p>
                <p>Choose an event on the left to see its text, conditions and choices, and play it on the test character.</p>
                <p>
                  New here? The writing guide is <code>docs/WRITING_EVENTS.md</code>. Use “Copy new-event template” to start
                  a new event.
                </p>
              </div>
            )}
          </main>

          <aside className="panel p-4 lg:col-span-2 xl:col-span-1">
            {setupError && <p className="mb-2 text-xs font-semibold text-blood">Test character error: {setupError}</p>}
            <TestCharacterForm setup={setup} onChange={setSetup} state={state} />
          </aside>
        </div>
      )}

      {playingScene && state && (
        <PlayPanel
          key={playing}
          title={playingScene.title}
          begin={(s) => forceScene(s, content, playingScene.id)}
          content={content}
          start={state}
          onClose={() => setPlaying(null)}
        />
      )}
      {playingEvent && state && (
        <PlayPanel
          key={playing}
          title={playingEvent.title}
          begin={(s) => forceEvent(s, playingEvent)}
          content={content}
          start={state}
          onClose={() => setPlaying(null)}
        />
      )}
    </div>
  );
}
