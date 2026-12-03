import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { celebrate } from '../../components/routine/Celebrate';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CategoryTabs, RoutineTabs, ShareMyRoutine, workingAreas } from '../../components/routine/Social';
import { BLUE, Btn, Bubble, ChipBtn, Heading, InputsPanel, Panel, PlusDot, iconFor, Label, PickerSheet, Pill, ScoreBar, Segmented, Shell, st, Timeline, useWide } from '../../components/routine/Kit';
import { icon3d } from '../../data/icons3d';
import { ShelfSheet } from '../../components/routine/ShelfSheet';
import { fill } from '../../lib/routine/shine';
import { analyze, buildNew, KIND_COLOR, KIND_LABEL } from '../../lib/routine/gaps';
import { allSteps, categoryFromText, hasInput, areaOf, AREAS, BEAUTY_ROUTINES, CATEGORY_LABEL, DAYS, defaultBeauty, defaultOccasion, newStepId, OCCASION_ICON, OCCASIONS, setRoutine, useCatalog, useRoutine, type RoutineState, type Step } from '../../lib/routine/model';
import { C, F } from '../../theme';

type Where = { list: 'wash' | 'every' } | { list: 'occ'; occ: string } | { list: 'beauty'; key: string };
const ORDER = ['pre_wash', 'shampoo', 'clarifying', 'anti_dandruff', 'swim', 'bond_builder', 'conditioner', 'deep_conditioner', 'leave_in', 'heat_protectant', 'styler', 'oil', 'scalp_treatment'];

const keyOf = (w: Where) => (w.list === 'occ' ? `occ:${w.occ}` : w.list === 'beauty' ? `b:${w.key}` : w.list);

/** Changing a routine reopens it, so it has to be submitted again. */
function update(s: RoutineState, w: Where, fn: (steps: Step[]) => Step[]): RoutineState {
  // Any change means they'll want to tap Finished! again.
  const submitted = { ...Object.fromEntries(Object.entries(s.submitted ?? {}).filter(([k]) => !k.startsWith('done:'))), [keyOf(w)]: false };
  if (w.list === 'occ') return { ...s, submitted, occ: { ...s.occ, [w.occ]: fn(s.occ[w.occ] ?? defaultOccasion(w.occ)) } };
  if (w.list === 'beauty') return { ...s, submitted, beauty: { ...(s.beauty ?? {}), [w.key]: fn(s.beauty?.[w.key] ?? defaultBeauty(w.key)) } };
  return { ...s, submitted, [w.list]: fn(s[w.list]) };
}

export default function Build() {
  const s = useRoutine();
  const cat = useCatalog();
  const wide = useWide();
  const [tab, setTab] = useState('Wash day');
  const areas = s.areas ?? ['hair'];
  const { area: param, shelf: openShelf } = useLocalSearchParams<{ area?: string; shelf?: string }>();
  const [areaTab, setAreaTab] = useState<string>(param ?? areas[0] ?? 'hair');
  useEffect(() => { if (param) setAreaTab(param); }, [param]);
  const area = areas.includes(areaTab as any) ? areaTab : areas[0] ?? 'hair';
  const routinesOf = (a: string) => BEAUTY_ROUTINES.filter(r => r.area === a);
  const [btab, setBtab] = useState<Record<string, string>>({});
  const [editDays, setEditDays] = useState(false);
  const [warn, setWarn] = useState(false);
  const [shelf, setShelf] = useState(openShelf === '1'); // from home: "Snap your shelf to see what you already own"
  const [open, setOpen] = useState<{ w: Where; id: string } | null>(null);
  const { score, gaps } = useMemo(() => analyze(s, cat), [s, cat]);
  // Rewards: every fit gain shows as "+N fit"; crossing 70 and 85 gets a bigger moment.
  const lastScore = useRef<number | null>(null);
  useEffect(() => {
    const was = lastScore.current; lastScore.current = score;
    if (was == null || score <= was) return;
    if (was < 85 && score >= 85) celebrate(`Glow tier · ${score}`, true);
    else if (was < 70 && score >= 70) celebrate(`Nearly there · ${score}`, true);
    else celebrate(`+${score - was} fit`);
  }, [score]);

  // "Build me a new one": fill a routine with the best pick for every step their goals need.
  useEffect(() => {
    if (s.mode !== 'new' || s.built || !cat.products.length || !s.goals.length || !areas.includes('hair')) return;
    const plan = buildNew(s, cat);
    const mk = (label: string, cat: string, item?: any): Step => ({ id: newStepId(), label, hint: cat, item });
    const wash = plan.filter(p => !['satin_pillowcase', 'bonnet', 'swim_cap', 'swim'].includes(p.g.fills[0]))
      .sort((a, b) => ORDER.indexOf(a.g.fills[0]) - ORDER.indexOf(b.g.fills[0]))
      .map(p => mk(p.g.title, p.g.fills[0]));
    const night = plan.find(p => ['satin_pillowcase', 'bonnet'].includes(p.g.fills[0]));
    setRoutine(r => ({ ...r, built: true, wash: wash.length ? wash : r.wash, every: night ? [mk('Night', night.g.fills[0])] : r.every }));
  }, [s.mode, s.built, cat, s.goals.length]);

  const stepsAt = (w: Where): Step[] => (w.list === 'occ' ? (s.occ[w.occ] ?? []) : w.list === 'beauty' ? (s.beauty?.[w.key] ?? []) : s[w.list]);
  const openStep = open ? stepsAt(open.w).find(x => x.id === open.id) ?? null : null;
  const edit = (fn: (st: Step) => Step) => open && setRoutine(r => update(r, open.w, steps => steps.map(x => (x.id === open.id ? fn(x) : x))));
  const addStep = (w: Where) => {
    const st: Step = { id: newStepId(), label: 'New step', hint: w.list === 'beauty' ? (defaultBeauty(w.key)[0]?.hint ?? 'moisturizer') : 'leave_in' };
    setRoutine(r => update(r, w, steps => [...steps, st]));
    setOpen({ w, id: st.id });
  };
  const removeStep = () => { if (!open) return; const o = open; setOpen(null); setRoutine(r => update(r, o.w, steps => steps.filter(x => x.id !== o.id))); };

  const list = (w: Where, steps: Step[]) => (
    <Timeline steps={steps} onOpen={x => setOpen({ w, id: x.id })} submitted={!!s.submitted?.[keyOf(w)]}
      onSubmit={() => { setRoutine(r => ({ ...r, submitted: { ...(r.submitted ?? {}), [keyOf(w)]: true } })); celebrate('Routine complete', true); }}
      extra={<View style={{ paddingBottom: 12 }}><Pressable onPress={() => addStep(w)} style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ marginLeft: 26, paddingHorizontal: 6, paddingVertical: 6, alignSelf: 'flex-start', borderRadius: 10, borderWidth: 1.5, borderColor: hovered ? '#7E3A4C' : 'transparent', backgroundColor: hovered ? '#F6E7E6' : 'transparent' })}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><PlusDot size={28} /><Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }}>Add another step</Text></View></Pressable></View>} />
  );

  // Quick add: every step as a tile. One tap = "I use this" (no brand needed); "Name it" adds the exact product if they want.
  const [view, setView] = useState<'Quick add' | 'In order'>('Quick add');
  const toggle = (w: Where, x: Step) => setRoutine(r => update(r, w, steps => steps.map(y => y.id !== x.id ? y : y.item
    ? { ...y, item: undefined }
    : { ...y, skipped: false, item: { kind: 'custom', brand: '', name: y.label, category: y.hint, tags: [], addedAt: Date.now() } as any })));
  const isNamed = (x: Step) => !!x.item && (x.item.kind !== 'custom' || !!x.item.brand?.trim() || (!!x.item.name && x.item.name !== x.label));
  const [gw, setGw] = useState(0);
  const tileW = gw ? Math.floor((gw - (wide ? 40 : 20)) / (wide ? 5 : 3)) : 96;
  const grid = (w: Where, steps: Step[]) => (
    <View style={{ gap: 14 }} onLayout={e => setGw(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {steps.map(x => {
          const on = !!x.item;
          const named = on && isNamed(x);
          return (
            <View key={x.id} style={{ width: tileW, gap: 4, alignItems: 'center', ...({ minWidth: 0 } as object) }}>
              <Pressable onPress={() => toggle(w, x)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={x.label} {...({ 'aria-checked': on } as object)}
                style={({ hovered, pressed, focused }: any) => ({ width: '100%', alignItems: 'center', gap: 6, paddingTop: 10, paddingBottom: 10, paddingHorizontal: 6, borderRadius: 20,
                  backgroundColor: on ? '#FFF7F9' : pressed ? '#F1F1F4' : '#FFFFFF', borderWidth: on ? 2 : 1, borderColor: on ? '#9E3550' : hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)',
                  transform: [{ scale: pressed ? 0.97 : 1 }], ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) })}>
                <Bubble category={x.item?.category ?? x.hint} size={54} item={named ? x.item : undefined} />
                <Text numberOfLines={2} style={{ fontFamily: F.semibold, fontSize: x.label.length > 9 ? 11.5 : 12.5, lineHeight: 15, color: C.ink, textAlign: 'center', ...({ wordBreak: 'normal', overflowWrap: 'normal', hyphens: 'auto' } as object) }}>{x.label}</Text>
                {on ? (
                  <View style={{ position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#9E3550', alignItems: 'center', justifyContent: 'center' }}>
                    <Svg width={12} height={12} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFF" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                  </View>
                ) : null}
              </Pressable>
              {on ? (
                <Pressable onPress={() => setOpen({ w, id: x.id })} accessibilityRole="button" accessibilityLabel={named ? `Change ${x.label} product` : `Name your ${x.label}`} hitSlop={6}
                  style={({ hovered }: any) => ({ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: hovered ? 'rgba(158,53,80,0.08)' : 'transparent' })}>
                  <Text numberOfLines={1} style={{ fontFamily: named ? F.medium : F.semibold, fontSize: 12, color: named ? '#4A4F63' : '#B42318', maxWidth: tileW, textDecorationLine: named ? 'none' : 'underline' }}>{named ? (x.item!.kind === 'custom' ? x.item!.name : x.item!.brand) : 'Name it'}</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
  // Type it: "CeraVe cleanser, Glossier Boy Brow, Nars blush". Each one fills the step it names.
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [typedNote, setTypedNote] = useState('');
  const addTyped = (_w: Where, _steps: Step[]) => {
    const parts = typed.split(/[\n,;]+/).map(t => t.trim()).filter(Boolean);
    let hit = 0; const missed: string[] = [];
    // Every routine in this area (face, eyes and lips; or wash day and everyday), so each name lands where it belongs.
    const wheres: Where[] = area === 'hair' ? [{ list: 'wash' }, { list: 'every' }] : routinesOf(area).map(r => ({ list: 'beauty', key: r.key }) as Where);
    const placed = new Set<string>();
    setRoutine(r0 => wheres.reduce((r, w) => update(r, w, list => {
      let out = [...list];
      for (const t of parts) {
        if (placed.has(t)) continue;
        const cat = categoryFromText(t);
        const i = cat ? out.findIndex(y => y.hint === cat || (cat === 'lips' && y.hint === 'lip_gloss')) : -1;
        if (i < 0) continue;
        placed.add(t); hit++;
        const words = t.split(/\s+/);
        out[i] = { ...out[i], skipped: false, item: { kind: 'custom', brand: words.length > 1 ? words[0] : '', name: t, category: out[i].hint, tags: [], addedAt: Date.now() } as any };
      }
      return out;
    }), r0));
    // A known product with no step for it yet (setting spray, say) gets its own step.
    const extra = parts.filter(t => !placed.has(t) && categoryFromText(t));
    if (extra.length && wheres[0]) setRoutine(r => update(r, wheres[0], list => [...list, ...extra.map(t => { const c = categoryFromText(t)!; const words = t.split(/\s+/); placed.add(t); hit++;
      return { id: newStepId(), label: CATEGORY_LABEL[c] ?? t, hint: c, item: { kind: 'custom', brand: words.length > 1 ? words[0] : '', name: t, category: c, tags: [], addedAt: Date.now() } as any } as Step; })]));
    parts.forEach(t => { if (!placed.has(t)) missed.push(t); });
    setTypedNote(`${hit} added${missed.length ? `. Not sure where these go: ${missed.join(', ')}` : '.'}`);
    if (!missed.length) { setTyped(''); setTyping(false); }
  };

  const prog = (steps: Step[]) => ({ done: steps.filter(x => x.item || x.skipped).length, total: steps.length });
  const dayNames = s.washDays.map(i => DAYS[i]).join(', ') || 'none yet';
  const rs = routinesOf(area);
  const rkey = btab[area] && rs.some(r => r.key === btab[area]) ? btab[area] : rs[0]?.key;
  const beautyBody = rkey ? (
    <View style={{ gap: 20 }}>
      {rs.length > 1 ? <View style={{ maxWidth: 420 }}><Segmented progress={Object.fromEntries(rs.map(r => [r.label, prog(s.beauty?.[r.key] ?? defaultBeauty(r.key))]))} options={rs.map(r => r.label)} value={rs.find(r => r.key === rkey)!.label} onChange={l => setBtab(b => ({ ...b, [area]: rs.find(r => r.label === l)!.key }))} /></View> : null}
      {view === 'Quick add' ? grid({ list: 'beauty', key: rkey }, s.beauty?.[rkey] ?? defaultBeauty(rkey)) : list({ list: 'beauty', key: rkey }, s.beauty?.[rkey] ?? defaultBeauty(rkey))}
    </View>
  ) : null;
  const hairBody = tab === 'Wash day' ? (
    <View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={[st.meta, { flex: 1, fontSize: 14, color: C.gray2 }]}>{`Wash days: ${dayNames}`}</Text>
        <ChipBtn label={editDays ? 'Done' : 'Change days'} tone={editDays ? 'dark' : 'default'} icon={editDays ? 'check' : 'calendar'} iconOnly={editDays} onPress={() => setEditDays(v => !v)} />
      </View>
      {editDays ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {DAYS.map((d, i) => {
            const on = s.washDays.includes(i);
            return (
              <Pressable key={d} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setRoutine(r => ({ ...r, washDays: on ? r.washDays.filter(x => x !== i) : [...r.washDays, i].sort() }))}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: hovered ? (on ? '#3F72D9' : '#ECEDEF') : on ? BLUE : '#fff', borderWidth: 1.5, borderColor: hovered ? '#7E3A4C' : on ? BLUE : '#E3E5E8' })}>
                <Text style={{ fontFamily: F.semibold, fontSize: 12, color: on ? '#fff' : C.gray2 }}>{d.slice(0, 2)}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={{ height: 1, backgroundColor: '#E6E8EB' }} accessibilityElementsHidden importantForAccessibility="no" />
      {view === 'Quick add' ? grid({ list: 'wash' }, s.wash) : list({ list: 'wash' }, s.wash)}
    </View>
  ) : tab === 'Everyday' ? (
    <View style={{ gap: 20 }}><Label>Between washes</Label>{view === 'Quick add' ? grid({ list: 'every' }, s.every) : list({ list: 'every' }, s.every)}</View>
  ) : (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 12 }}>
        <Label>Add an occasion</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {OCCASIONS.map(o => <Pill key={o} label={o} on={s.occasions.includes(o)} onPress={() => setRoutine(r => r.occasions.includes(o) ? { ...r, occasions: r.occasions.filter(x => x !== o) } : { ...r, occasions: [...r.occasions, o], occ: { ...r.occ, [o]: r.occ[o] ?? defaultOccasion(o) } })} />)}
        </View>
      </View>
      {s.occasions.length === 0 ? <Text style={st.sub}>Add moments that are hard on hair, like swimming or sleep.</Text> : null}
      {s.occasions.map(o => (
        <View key={o} style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Image source={icon3d(OCCASION_ICON[o] ?? 'drop')} style={{ width: 36, height: 36 }} /></View>
            <Text style={{ fontFamily: F.semibold, fontSize: 17, color: C.ink }}>{o}</Text>
          </View>
          {list({ list: 'occ', occ: o }, s.occ[o] ?? [])}
        </View>
      ))}
    </View>
  );
  const body = area === 'hair' ? hairBody : beautyBody;
  const curW: Where | null = area === 'hair' ? (tab === 'Wash day' ? { list: 'wash' } : tab === 'Everyday' ? { list: 'every' } : null) : rkey ? { list: 'beauty', key: rkey } : null;
  // The button glows once every step in the routine on screen is filled or skipped.
  const shownSteps = area === 'hair' ? (tab === 'Wash day' ? s.wash : tab === 'Everyday' ? s.every : s.occasions.flatMap(o => s.occ[o] ?? [])) : (rkey ? s.beauty?.[rkey] ?? [] : []);
  const allDone = shownSteps.length > 0 && shownSteps.every(x => x.item?.addedAt || x.skipped);
  const logged = allSteps(s).some(x => x.step.item?.addedAt);
  const idx = Math.max(0, areas.indexOf(area as any));
  const nextArea = areas[idx + 1];
  const areaLabel = (a: string) => AREAS.find(x => x.key === a)?.label ?? a;
  // Every product they tapped has to be named (and matched) before gaps are found: an unnamed "Blush" can't be checked.
  const used = allSteps(s).filter(x => x.step.item);
  const unnamed = used.filter(x => !isNamed(x.step));
  const goName = (x: { where: string; step: Step }) => {
    const b = BEAUTY_ROUTINES.find(r => r.key === x.where);
    const w: Where = b ? { list: 'beauty', key: b.key } : x.where === 'Wash day' ? { list: 'wash' } : x.where === 'Everyday' ? { list: 'every' } : { list: 'occ', occ: x.where };
    if (b) { setAreaTab(b.area); setBtab(t => ({ ...t, [b.area]: b.key })); } else { setAreaTab('hair'); setTab(x.where === 'Wash day' || x.where === 'Everyday' ? x.where : 'Occasions'); }
    setView('Quick add'); setOpen({ w, id: x.step.id });
  };
  // "Finished!": they've named everything they use. Only then can Moi find the gaps.
  const finished = !!s.submitted?.[`done:${area}`] && used.length > 0 && !unnamed.length;
  const finish = () => {
    if (unnamed.length) { setWarn(true); goName(unnamed[0]); return; }
    setRoutine(r => ({ ...r, submitted: { ...(r.submitted ?? {}), [`done:${area}`]: true } }));
    celebrate('Routine finished!', true);
  };
  const findGaps = () => {
    if (!used.length || !hasInput(s)) { setWarn(true); return; }
    if (unnamed.length) { setWarn(true); goName(unnamed[0]); return; }
    if (!finished) { setWarn(true); return; }
    router.push('/routine/setup');
  };

  return (
    <Shell active="build" step={areas.length > 1 ? `Routine ${idx + 1} of ${areas.length}` : '2 of 3'} side={wide ? <View style={{ gap: 12 }}><InputsPanel compact s={s} /></View> : undefined}
      footer={<View style={{ gap: 8, width: wide ? undefined : '100%', alignItems: wide ? 'flex-end' : 'stretch' }}>{warn && !unnamed.length && used.length && !finished ? <View accessibilityRole="alert" style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#FEF3F2', borderWidth: 1, borderColor: '#FECDCA' }}><Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#B42318' }}>Tap Finished! when everything you use is added.</Text></View> : null}{warn && unnamed.length ? <View accessibilityRole="alert" style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#FEF3F2', borderWidth: 1, borderColor: '#FECDCA' }}><Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#B42318' }}>{`Name ${unnamed.length === 1 ? 'your' : `these ${unnamed.length}`} first: ${unnamed.slice(0, 3).map(x => x.step.label).join(', ')}${unnamed.length > 3 ? '…' : ''}`}</Text></View> : null}{warn && !hasInput(s) ? <View accessibilityRole="alert" style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#FEF3F2', borderWidth: 1, borderColor: '#FECDCA' }}><Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#B42318' }}>Add at least one product you use, or skip the steps you don’t do.</Text></View> : null}<Btn glow={finished} label={nextArea ? `Next: ${areaLabel(nextArea).toLowerCase()} routine` : 'Find my gaps'} onPress={() => (nextArea ? router.push({ pathname: '/routine/build', params: { area: nextArea } }) : findGaps())} /></View>}>
      {/* Routine section: my routine, saved ones, Moi's and trending, and every beauty category. Always shown. */}
      <RoutineTabs active="mine" /><CategoryTabs mode="build" active={area} working={workingAreas(s)} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}><Heading title={`${s.mode === 'new' ? 'Your new' : 'Your'} ${area === 'hair' ? 'hair' : areaLabel(area).toLowerCase()} routine`} sub={s.mode === 'new' ? 'Steps your answers need. Add or skip each.' : 'Find what’s missing in 2 steps.'} /></View>
        <ShareMyRoutine s={s} />
      </View>
      {/* Building toward a look: keep it in view, one tap back to Moi's answer. */}
      {s.lookText ? (
        <Pressable onPress={() => router.push('/routine/look')} accessibilityRole="button" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 0.5, borderColor: 'rgba(20,20,40,0.10)', maxWidth: 640 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 13, color: '#4A4858', flexShrink: 1 }}>{`Your look: ${s.lookText}`}</Text>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#5F55A3' }}>See it</Text>
        </Pressable>
      ) : null}
      {area === 'hair' ? <View style={{ maxWidth: 420 }}><Segmented progress={{ 'Wash day': prog(s.wash), Everyday: prog(s.every), Occasions: prog(s.occasions.flatMap(o => s.occ[o] ?? [])) }} options={['Wash day', 'Everyday', 'Occasions']} value={tab} onChange={setTab} /></View> : null}
      {/* The fast ways in: one photo of the shelf, or type the list. Then tap tiles for the rest. */}
      <View style={{ flexDirection: 'row', gap: 10, maxWidth: 720 }}>
        {([['Snap your shelf', 'One photo', 'M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', () => setShelf(true)],
           ['Type a list', 'Paste product names', 'M5 7h14M5 12h14M5 17h9', () => { setTyping(v => !v); setTypedNote(''); }]] as const).map(([t, sub, d, on]) => (
          <Pressable key={t} onPress={on} accessibilityRole="button" accessibilityLabel={t}
            style={({ hovered, pressed, focused }: any) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: pressed ? '#F1F1F4' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.98 : 1 }], ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) })}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: '#F6DDE4', alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={20} height={20} viewBox="0 0 24 24"><Path d={d} stroke="#9E3550" strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>{t}</Text>
              <Text numberOfLines={1} style={[st.meta, { fontSize: 12 }]}>{sub}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      {typing && curW ? (
        <View style={{ maxWidth: 720, gap: 8, padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(17,17,20,0.08)' }}>
          <TextInput value={typed} onChangeText={setTyped} multiline autoFocus placeholder={'One per line or comma, e.g.\nCeraVe cleanser, Glossier Boy Brow, Nars blush'} placeholderTextColor="#8A8DA0" accessibilityLabel="Type the products you use"
            style={{ minHeight: 84, fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: C.ink, ...({ outlineStyle: 'none' } as object) }} />
          {typedNote ? <Text accessibilityLiveRegion="polite" style={[st.meta, { color: '#4A4F63' }]}>{typedNote}</Text> : null}
          <Btn label="Add to my routine" onPress={() => addTyped(curW, stepsAt(curW))} disabled={!typed.trim()} style={{ alignSelf: wide ? 'flex-start' : 'stretch' }} />
        </View>
      ) : null}
      {/* Live: how complete the routine is, and how many gaps are left (once they've added something). */}
      {logged || shownSteps.some(x => x.item) ? <View style={{ maxWidth: 720, gap: 6 }} accessible accessibilityLabel={`Routine fit ${score}. ${gaps.length} gaps found.`}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>{`Routine fit ${score}`}</Text>
          <Text style={{ fontFamily: F.medium, fontSize: 14, color: gaps.length ? '#9E3550' : '#1E7A46' }}>{gaps.length ? `${gaps.length} gap${gaps.length === 1 ? '' : 's'} found` : 'No gaps'}</Text>
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(17,17,20,0.08)', overflow: 'hidden' }}><View style={{ width: `${Math.max(4, Math.min(100, score))}%`, height: 8, borderRadius: 4, backgroundColor: '#9E3550' }} /></View>
      </View> : null}
      <ShelfSheet open={shelf} area={area as any} onClose={() => setShelf(false)} />
      {s.mode === 'new' && areas.includes('hair') && !s.goals.length ? <Text style={st.sub}>Pick your goals first.</Text> : null}
      {/* The steps sit on a frosted plate so they read clearly over the ambient ground. */}
      <Panel style={{ maxWidth: 720, paddingVertical: 16 }}>
        {/* Two clear steps, and one quiet way to change the order. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#9E3550', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 13, color: '#FFF' }}>1</Text></View>
            <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink, flexShrink: 1 }}>{view === 'Quick add' ? 'Tap and name what you use' : 'Put your steps in order'}</Text>
          </View>
          <Pressable onPress={() => setView(v => (v === 'Quick add' ? 'In order' : 'Quick add'))} accessibilityRole="button" hitSlop={6}
            style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: pressed ? 'rgba(17,17,20,0.08)' : hovered ? 'rgba(17,17,20,0.05)' : 'transparent', ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4' } as object) : {}) })}>
            <Text style={{ fontFamily: F.medium, fontSize: 13, color: '#4A4F63', textDecorationLine: 'underline' }}>{view === 'Quick add' ? 'Edit order' : 'Back to tiles'}</Text>
          </Pressable>
        </View>
        {body}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: used.length && !unnamed.length ? '#9E3550' : 'rgba(17,17,20,0.15)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 13, color: '#FFF' }}>2</Text></View>
          <Text style={{ fontFamily: F.semibold, fontSize: 15, color: used.length ? C.ink : '#8A8DA0', flexShrink: 1 }}>{!used.length ? 'Tap Finished! when you’re done' : unnamed.length ? `Name ${unnamed.length} more, then tap Finished!` : finished ? 'Done. Tap Find my gaps' : `${used.length} named. Tap Finished!`}</Text>
        </View>
        {used.length && !unnamed.length && !finished ? (
          <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel="Finished"
            style={({ hovered, pressed, focused }: any) => ({ marginTop: 12, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#7E2A41' : hovered ? '#8E2F48' : '#9E3550', transform: [{ scale: pressed ? 0.98 : 1 }], ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) })}>
            <Text style={{ fontFamily: F.semibold, fontSize: 16, color: '#FFF' }}>Finished!</Text>
          </Pressable>
        ) : null}
      </Panel>
      <PickerSheet step={openStep} onClose={() => setOpen(null)}
        onPick={item => { edit(x => ({ ...x, item: { ...item, addedAt: Date.now() }, skipped: false, label: x.label === 'New step' ? CATEGORY_LABEL[item.category] ?? x.label : x.label })); if (item.kind !== 'custom' || item.tags.length) setOpen(null); }}
        onRemove={() => (openStep?.item ? edit(x => ({ ...x, item: undefined })) : removeStep())}
        onRename={label => edit(x => ({ ...x, label }))}
        onSkip={() => { edit(x => ({ ...x, skipped: !x.skipped, item: x.skipped ? x.item : undefined })); setOpen(null); }} />
    </Shell>
  );
}
