import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Btn, Shell, useWide } from '../../components/routine/Kit';
import { Avatar, MeSection } from '../../components/routine/MeCard';
import { SectionCard } from '../../components/ui';
import { AREA_Q, AREAS, DAYS, allSteps, hasInfo, pref, setRoutine, useCatalog, useRoutine } from '../../lib/routine/model';
import { enablePush } from '../../lib/push';
import { syncReady } from '../../lib/routine/nudges';
import { useAccess } from '../../lib/routine/access';
import { analyze } from '../../lib/routine/gaps';
import { myPage, pageUrl, savePage, shareLink, shareText, stepCount, snapshot, type Page } from '../../lib/routine/social';
import { useStore } from '../../state/store';
import { C, F } from '../../theme';

// The Moi Routine account profile. Same layout as the Routine tracker's Profile tab (avatar header,
// grouped cards with label/value rows) so both halves of Moi feel like one app.

const Chev = () => <Svg width={8} height={13} viewBox="0 0 8 14"><Path d="M1.5 1.5 6.5 7l-5 5.5" stroke="#9A9A9A" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const crown = require('../../../assets/crown-pink.png');

function Row({ k, v, onPress, first }: { k: string; v?: string; onPress?: () => void; first?: boolean }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderTopColor: '#EFEFF1', backgroundColor: pressed && onPress ? '#F7F7F8' : 'transparent' })}>
      <Text style={{ fontFamily: F.regular, fontSize: 16, color: v ? C.gray : C.ink }}>{k}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1, marginLeft: 16 }}>
        {v ? <Text style={{ fontFamily: F.medium, fontSize: 16, color: C.ink, textAlign: 'right', flexShrink: 1 }}>{v}</Text> : null}
        {onPress ? <Chev /> : null}
      </View>
    </Pressable>
  );
}

/** "My routine page": a public link (usemoi.com/u/<handle>) to show their routine, e.g. in a bio. Off until they publish. */
function ShareCard({ suggested, s, display }: { suggested: string; s: ReturnType<typeof useRoutine>; display?: string }) {
  const [page, setPage] = useState<Page | null | undefined>(undefined);
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [pub, setPub] = useState(true);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { myPage().then(p => { setPage(p); setHandle(p?.handle ?? suggested); setBio(p?.bio ?? ''); setPub(p ? p.is_public : true); }).catch(() => setPage(null)); }, [suggested]);
  const save = async () => {
    setBusy(true); setMsg('');
    const r = await savePage({ handle, bio, is_public: pub, name: display }, s);
    setBusy(false);
    if (!r.ok) { setMsg(r.why); return; }
    const p = await myPage(); setPage(p); setMsg(pub ? 'Your routine page is live.' : 'Saved. Only you can see it.');
  };
  const copy = async () => {
    if (!page) return;
    const url = pageUrl(page.handle);
    const out = await shareLink(url, shareText(display, page.routine, true));
    if (out === 'copied') setMsg('Link copied.');
  };
  const input = { fontFamily: F.medium, fontSize: 15, color: C.ink, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#F4F4F6', ...({ outlineStyle: 'none' } as object) };
  const changed = !!page && stepCount(page.routine) !== stepCount(snapshot(s));
  return (
    <View style={{ gap: 12, paddingVertical: 14 }}>
      <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.gray }}>Get a link to your routine for your bio. People can see your products and follow your routine.</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.gray }}>usemoi.com/u/</Text>
        <TextInput value={handle} onChangeText={t => setHandle(t.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20))} placeholder="yourname" autoCapitalize="none" accessibilityLabel="Your link name" style={[input, { flex: 1, minWidth: 0 }]} />
      </View>
      <TextInput value={bio} onChangeText={t => setBio(t.slice(0, 140))} placeholder="A line about your routine (optional)" accessibilityLabel="About your routine" style={input} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: C.ink }}>Public</Text>
        <Switch value={pub} onValueChange={setPub} accessibilityLabel="Make my routine page public" />
      </View>
      <Btn label={busy ? 'Saving…' : page ? (changed ? 'Update with my latest routine' : 'Save changes') : 'Create my routine link'} onPress={busy ? undefined : save} />
      {page ? (
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Btn kind="small" label="Share link" onPress={copy} />
          <Btn kind="small" label="View my page" onPress={() => router.push(`/u/${page.handle}` as any)} />
        </View>
      ) : null}
      {msg ? <Text style={{ fontFamily: F.medium, fontSize: 13, color: /taken|first|Use|Couldn/.test(msg) ? '#A8576A' : C.gray }}>{msg}</Text> : null}
    </View>
  );
}

export default function RoutineProfile() {
  const s = useRoutine();
  const cat = useCatalog();
  const wide = useWide();
  const a = useAccess();
  const { name, account } = useStore();
  const signedIn = !!account && !account.anonymous;
  const who = account?.email ?? account?.phone ?? '';
  const fit = useMemo(() => (hasInfo(s) ? analyze(s, cat) : null), [s, cat]);
  const logged = allSteps(s).filter(x => x.step.item?.addedAt).length;
  const plan = a.founder ? `Founding Royal #${a.spot}` : a.paid ? 'Royal plan' : a.test ? 'Test unlock' : 'No plan yet';
  const hair = [s.hair.texture, s.hair.strands, s.hair.scalp && `${s.hair.scalp} scalp`].filter(Boolean).join(' · ');
  const area = (s.areas ?? ['hair'])[0] ?? 'hair';
  const card = { marginTop: 32, paddingVertical: 2, paddingHorizontal: 18, maxWidth: 640 };

  return (
    <Shell active="profile">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, maxWidth: 640 }}>
        <View>
          <Avatar fallback={require('../../../assets/avatar.png')} />
          {/* Crown perches on the head the way it sits on the "o" in the Moi logo: off to the top-left, tipped well over. */}
          {a.ok ? <Image source={crown} resizeMode="contain" style={{ position: 'absolute', top: -1, left: 17, width: 27, height: 27.4, transform: [{ rotate: '-26deg' }] }} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 26, color: C.ink }}>{name && name !== 'Your name' ? name : 'Your royal profile'}</Text>
          <Text style={{ fontFamily: F.medium, fontSize: 14, color: C.gray }}>{[plan, hair].filter(Boolean).join(' · ')}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? '#E3E3E6' : '#F2F2F4', alignItems: 'center', justifyContent: 'center' })} accessibilityLabel="Settings">
          <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" stroke={C.ink} strokeWidth={1.9} fill="none" /><Path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" stroke={C.ink} strokeWidth={1.9} strokeLinejoin="round" fill="none" /></Svg>
        </Pressable>
      </View>

      {!signedIn ? (
        <View style={{ marginTop: 24, padding: 18, borderRadius: 24, backgroundColor: C.goldSoft, borderWidth: 1, borderColor: '#F1DDAA', gap: 12, maxWidth: 640 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 17, color: C.ink }}>Save your crown</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#7A6A4A' }}>Add your email so your plan, routine and founding spot follow you to any device.</Text>
          <Btn label="Create my account" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'signup', next: '/routine/profile' } })} style={{ alignSelf: wide ? 'flex-start' : 'stretch' }} />
        </View>
      ) : null}

      <MeSection />

      {/* What they told Moi during onboarding, always kept here. */}
      {s.prefs?.onb_goal?.length || s.prefs?.onb_spend?.length ? (
        <SectionCard label="MY GOALS" style={card}>
          <View>
            <Row first k="Goal" v={s.prefs?.onb_goal?.[0] ?? 'Not set'} />
            <Row k="Focus" v={(s.areas ?? []).map(x => AREAS.find(y => y.key === x)?.label ?? x).join(', ') || 'Not set'} />
            <Row k="Spend a month" v={s.prefs?.onb_spend?.[0] ?? 'Not set'} />
            <Row k="Products sitting unused" v={s.prefs?.onb_unused?.[0] ?? 'Not set'} />
            <Row k="Hardest part" v={s.prefs?.onb_pains?.length ? s.prefs.onb_pains.join(', ') : 'Not set'} />
            <Row k="Change my answers" onPress={() => router.push('/start')} />
          </View>
        </SectionCard>
      ) : null}

      <SectionCard label="MY CROWN" style={card}>
        <View>
          <Row first k="Plan" v={plan} onPress={a.ok ? undefined : () => router.push('/routine/plans')} />
          {a.founder ? <Row k="Database access" v="Lifetime" /> : null}
        </View>
      </SectionCard>

      {area === 'hair' ? (
        <SectionCard label="MY HAIR" style={card}>
          <View>
            <Row first k={s.goals.length > 1 ? 'Goals' : 'Goal'} v={s.goals.join(', ') || undefined} onPress={() => router.push('/routine/about')} />
            <Row k="Hair" v={hair || undefined} onPress={() => router.push('/routine/about')} />
            <Row k="Color or chemical" v={s.hair.treated || undefined} />
            <Row k="Budget" v={s.hair.budget || undefined} />
          </View>
        </SectionCard>
      ) : (
        <SectionCard label={`MY ${(AREAS.find(x => x.key === area)?.label ?? '').toUpperCase()}`} style={card}>
          <View>
            {AREA_Q.filter(q => q.area === area).map((q, i) => <Row key={q.key} first={i === 0} k={q.label.replace(/ · .*/, '')} v={pref(s, q.key).join(', ') || undefined} onPress={() => router.push('/routine/about')} />)}
            <Row k="Budget" v={s.hair.budget || undefined} />
          </View>
        </SectionCard>
      )}

      <SectionCard label="MY ROUTINE" style={card}>
        <View>
          {area === 'hair' ? <Row first k="Wash days" v={s.washDays.map(d => DAYS[d]).join(', ') || undefined} onPress={() => router.push('/routine/build')} /> : <Row first k="Routine" v={AREAS.find(x => x.key === area)?.label} onPress={() => router.push('/routine/build')} />}
          <Row k="Products logged" v={String(logged)} onPress={() => router.push('/routine/build')} />
          <Row k="Routine fit" v={fit ? String(fit.score) : undefined} onPress={() => router.push('/routine/gaps')} />
          <Row k="Gaps to fill" v={fit ? String(fit.gaps.length) : undefined} onPress={() => router.push('/routine/gaps')} />
        </View>
      </SectionCard>

      <SectionCard label="MY ROUTINE LINK" style={card}>
        {signedIn ? <ShareCard s={s} display={name && name !== 'Your name' ? name : undefined} suggested={(name && name !== 'Your name' ? name : who.split('@')[0] ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20)} />
          : <View style={{ paddingVertical: 14 }}><Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.gray }}>Create your account to get a link that shows off your routine.</Text></View>}
      </SectionCard>

      {signedIn ? (
        <SectionCard label="NUDGES" style={card}>
          <ReadyPicker hour={s.readyHour ?? null} />
        </SectionCard>
      ) : null}

      <SectionCard label="ACCOUNT" style={card}>
        <View>
          {signedIn ? <Row first k="Signed in as" v={who} /> : null}
          <Row first={!signedIn} k="Edit my name" onPress={() => router.push('/details')} />
        </View>
      </SectionCard>
    </Shell>
  );
}

/** The get-ready nudge: mornings, evenings or off. Turning it on asks for notifications if needed. */
function ReadyPicker({ hour }: { hour: number | null }) {
  const [note, setNote] = React.useState('');
  const cur = hour == null ? 'off' : hour < 12 ? 'am' : 'pm';
  const pick = async (v: 'am' | 'pm' | 'off') => {
    const h = v === 'off' ? null : v === 'am' ? 8 : 18;
    setRoutine(r => ({ ...r, readyAsked: true, readyHour: h }));
    if (h == null) { syncReady(null); setNote(''); return; }
    const res = await enablePush().catch(() => 'unsupported' as const);
    syncReady(res === 'on' ? h : null);
    setNote(res === 'on' ? '' : res === 'needs-home-screen' ? 'On iPhone, add Moi to your Home Screen first (Share, then Add to Home Screen).' : res === 'denied' ? 'Notifications are blocked for Moi. Allow them in your browser settings.' : 'This browser can’t show nudges. Try Moi on your phone.');
  };
  const opt = (v: 'am' | 'pm' | 'off', label: string) => {
    const on = cur === v;
    return (
      <Pressable key={v} onPress={() => pick(v)} accessibilityRole="radio" accessibilityState={{ checked: on }}
        style={({ hovered, pressed, focused }: any) => ({ flex: 1, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (hovered ? '#2A2A30' : '#111114') : pressed ? '#E3E3E8' : hovered ? '#EEEEF2' : '#F6F6F8', borderWidth: 1, borderColor: on ? '#111114' : 'rgba(17,17,20,0.14)', transform: [{ scale: pressed ? 0.98 : 1 }], ...(focused ? { outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } : {}) } as any)}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: on ? '#fff' : C.ink }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ paddingVertical: 14, gap: 10 }}>
      <View style={{ gap: 2 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }}>Getting-ready nudge</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.gray }}>A look from your shelf when you usually get ready. Once a day at most.</Text>
      </View>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>{opt('am', 'Mornings')}{opt('pm', 'Evenings')}{opt('off', 'Off')}</View>
      {note ? <Text accessibilityRole="alert" style={{ fontFamily: F.medium, fontSize: 12, lineHeight: 17, color: '#8A3A50' }}>{note}</Text> : null}
    </View>
  );
}
