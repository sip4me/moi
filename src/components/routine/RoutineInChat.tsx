import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { celebrate } from './Celebrate';
import { Heading, Panel, PickerSheet, Segmented, st, Timeline } from './Kit';
import { ShelfSheet } from './ShelfSheet';
import { icon3d } from '../../data/icons3d';
import { BEAUTY_ROUTINES, CATEGORY_LABEL, DAYS, defaultBeauty, defaultOccasion, setRoutine, useRoutine, type RoutineState, type Step } from '../../lib/routine/model';
import { C, F } from '../../theme';

type Where = { list: 'wash' | 'every' } | { list: 'occ'; occ: string } | { list: 'beauty'; key: string };
const keyOf = (w: Where) => (w.list === 'occ' ? `occ:${w.occ}` : w.list === 'beauty' ? `b:${w.key}` : w.list);
/** Changing a routine reopens it, so it has to be submitted again (same rule as the Routine tab). */
function update(s: RoutineState, w: Where, fn: (steps: Step[]) => Step[]): RoutineState {
  const submitted = { ...(s.submitted ?? {}), [keyOf(w)]: false };
  if (w.list === 'occ') return { ...s, submitted, occ: { ...s.occ, [w.occ]: fn(s.occ[w.occ] ?? defaultOccasion(w.occ)) } };
  if (w.list === 'beauty') return { ...s, submitted, beauty: { ...(s.beauty ?? {}), [w.key]: fn(s.beauty?.[w.key] ?? defaultBeauty(w.key)) } };
  return { ...s, submitted, [w.list]: fn(s[w.list]) };
}

/** The Routine tab's editor, inside the chat: same heading, tabs, shelf snap and step timeline, and it saves to the same routine. */
export function RoutineInChat() {
  const s = useRoutine();
  const area = (s.areas ?? ['hair'])[0] ?? 'hair';
  const [tab, setTab] = useState('Wash day');
  const rs = BEAUTY_ROUTINES.filter(r => r.area === area);
  const [bkey, setBkey] = useState<string | undefined>(rs[0]?.key);
  const [open, setOpen] = useState<{ w: Where; id: string } | null>(null);
  const [shelf, setShelf] = useState(false);
  const stepsAt = (w: Where): Step[] => (w.list === 'occ' ? (s.occ[w.occ] ?? []) : w.list === 'beauty' ? (s.beauty?.[w.key] ?? defaultBeauty(w.key)) : s[w.list]);
  const openStep = open ? stepsAt(open.w).find(x => x.id === open.id) ?? null : null;
  const edit = (fn: (x: Step) => Step) => open && setRoutine(r => update(r, open.w, steps => steps.map(x => (x.id === open.id ? fn(x) : x))));
  const prog = (steps: Step[]) => ({ done: steps.filter(x => x.item || x.skipped).length, total: steps.length });
  const list = (w: Where, steps: Step[]) => (
    <Timeline steps={steps} onOpen={x => setOpen({ w, id: x.id })} submitted={!!s.submitted?.[keyOf(w)]}
      onSubmit={() => { setRoutine(r => ({ ...r, submitted: { ...(r.submitted ?? {}), [keyOf(w)]: true } })); celebrate('Routine complete', true); }} />
  );
  const areaName = area === 'hair' ? 'hair' : area === 'skin' ? 'skin' : area === 'body' ? 'body' : 'makeup';
  const body = area === 'hair'
    ? tab === 'Wash day' ? (
      <View style={{ gap: 16 }}>
        <Text style={[st.meta, { fontSize: 14, color: C.gray2 }]}>{`Wash days: ${s.washDays.map(i => DAYS[i]).join(', ') || 'none yet'}`}</Text>
        <View style={{ height: 1, backgroundColor: '#E6E8EB' }} />
        {list({ list: 'wash' }, s.wash)}
      </View>
    ) : tab === 'Everyday' ? list({ list: 'every' }, s.every)
    : s.occasions.length ? <View style={{ gap: 20 }}>{s.occasions.map(o => <View key={o} style={{ gap: 10 }}><Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }}>{o}</Text>{list({ list: 'occ', occ: o }, s.occ[o] ?? [])}</View>)}</View>
    : <Text style={st.sub}>Add moments like swimming or sleep from the routine tab.</Text>
    : bkey ? list({ list: 'beauty', key: bkey }, s.beauty?.[bkey] ?? defaultBeauty(bkey)) : null;

  return (
    <View style={{ gap: 18, padding: 18, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }}>
      <Heading small title={`Your ${areaName} routine`} sub="Add what you use, in order. Skip any step." />
      {area === 'hair'
        ? <Segmented progress={{ 'Wash day': prog(s.wash), Everyday: prog(s.every), Occasions: prog(s.occasions.flatMap(o => s.occ[o] ?? [])) }} options={['Wash day', 'Everyday', 'Occasions']} value={tab} onChange={setTab} />
        : rs.length > 1 && bkey ? <Segmented progress={Object.fromEntries(rs.map(r => [r.label, prog(s.beauty?.[r.key] ?? defaultBeauty(r.key))]))} options={rs.map(r => r.label)} value={rs.find(r => r.key === bkey)!.label} onChange={l => setBkey(rs.find(r => r.label === l)!.key)} /> : null}
      <Pressable onPress={() => setShelf(true)} accessibilityRole="button" accessibilityLabel="Snap your shelf"
        style={({ hovered, pressed }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: pressed ? 'rgba(255,255,255,0.95)' : hovered ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.6)' })}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: '#EEF0FB', alignItems: 'center', justifyContent: 'center' }}><Image source={icon3d('mirror')} style={{ width: 24, height: 24 }} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 14, color: '#4652B5' }}>Snap your shelf</Text>
          <Text style={st.meta}>One photo adds everything we recognise.</Text>
        </View>
        <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#8E92A8' }}>›</Text>
      </Pressable>
      <ShelfSheet open={shelf} area={area as any} onClose={() => setShelf(false)} />
      <Panel style={{ paddingVertical: 16 }}>{body}</Panel>
      <PickerSheet step={openStep} onClose={() => setOpen(null)}
        onPick={item => { edit(x => ({ ...x, item: { ...item, addedAt: Date.now() }, skipped: false, label: x.label === 'New step' ? CATEGORY_LABEL[item.category] ?? x.label : x.label })); if (item.kind !== 'custom' || item.tags.length) setOpen(null); }}
        onRemove={() => edit(x => ({ ...x, item: undefined }))}
        onRename={label => edit(x => ({ ...x, label }))}
        onSkip={() => { edit(x => ({ ...x, skipped: !x.skipped, item: x.skipped ? x.item : undefined })); setOpen(null); }} />
    </View>
  );
}
