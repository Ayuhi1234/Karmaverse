import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useTheme, makeStyles } from '../../theme';
import { setPageMeta } from '../../utils/pageMeta';
import { WebFooter } from '../../components/shared/WebFooter';
import { eventHub, LeaderboardPage, fmtDate } from '../../services/eventhub';
import { EventHubHeader, StateView, useColumns, Pop, FadeIn, CountUp, useReducedMotion } from '../../components/events/EventUI';
import { Animated, Easing } from 'react-native';

type Scope = 'event' | 'day' | 'overall';

// Gold, silver and bronze, toned to sit with the earthy palette.
const MEDALS = [
  { bg: '#fde68a', ring: '#f59e0b', ink: '#713f12' },
  { bg: '#e2e8f0', ring: '#94a3b8', ink: '#334155' },
  { bg: '#fed7aa', ring: '#c2410c', ink: '#7c2d12' },
];

// karmaverse.earth/events/:slug/leaderboard (slug "overall" shows every event combined).
export function EventLeaderboardScreen({ navigation, route }: any) {
  const slug = String(route?.params?.slug || 'overall');
  const isOverall = slug === 'overall';
  const styles = useStyles();
  const { colors } = useTheme();
  const { isPhone } = useColumns();
  const [scope, setScope] = useState<Scope>(isOverall ? 'overall' : 'event');
  const [day, setDay] = useState(1);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeaderboardPage | null>(null);
  const [days, setDays] = useState<number[]>([]);
  const [title, setTitle] = useState(isOverall ? 'Overall leaderboard' : 'Leaderboard');
  const [eventTitle, setEventTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setData(null);
    try {
      const d = await eventHub.leaderboard(slug, scope, scope === 'day' ? day : undefined, page);
      setData(d);
      if (d.event) { setDays(Array.from(new Set(d.event.days)).sort((a, b) => a - b)); setTitle(d.event.title); setEventTitle(d.event.title); }
    } catch (e: any) {
      setError(e?.message || "Couldn't load the leaderboard.");
    }
  }, [slug, scope, day, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => setPageMeta({
    // "7 Days of Karma: leaderboard" once the event name is known, else just "Leaderboard".
    title: `${eventTitle && !isOverall ? `${eventTitle}: leaderboard` : title} | KarmaVerse EventHub`,
    description: 'Ranked by verified points. Ties go to whoever reached the score first.',
  }), [title, eventTitle, isOverall]);

  // The leaderboard views on offer. The selected one is a plain label, not a button,
  // so it never looks clickable while doing nothing (e.g. Overall on the overall page).
  // Time-based views (Weekly, Monthly, Yearly) can be added to this list later, once the
  // EventHub backend can rank verified points by date. "Daily" here means one event day.
  const tabs: { label: string; scope: Scope; show: boolean }[] = [
    { label: 'This event', scope: 'event', show: !isOverall },
    { label: 'Daily', scope: 'day', show: !isOverall && days.length > 1 },
    { label: 'Overall', scope: 'overall', show: true },
  ];
  const tab = (label: string, s: Scope) => scope === s ? (
    <View key={s} style={[styles.tab, styles.tabOn, styles.tabStatic]} accessibilityRole="tab" accessibilityState={{ selected: true }}>
      <Text selectable={false} style={[styles.tabText, styles.tabTextOn]}>{label}</Text>
    </View>
  ) : (
    <TouchableOpacity key={s} onPress={() => { setScope(s); setPage(1); }} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: false }}>
      <Text style={styles.tabText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <EventHubHeader navigation={navigation} title={title} subtitle="Ranked by verified points. Ties go to whoever got there first." active="events" />
        <View style={styles.page}>
          <View style={styles.tabs} accessibilityRole="tablist">
            {tabs.filter((t) => t.show).map((t) => tab(t.label, t.scope))}
          </View>
          {scope === 'day' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
              {days.map((d) => (
                <TouchableOpacity key={d} onPress={() => { setDay(d); setPage(1); }} style={[styles.dayChip, day === d && styles.dayChipOn]}>
                  <Text style={[styles.dayChipText, day === d && styles.dayChipTextOn]}>Day {d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <StateView loading={!data && !error} error={error} onRetry={load} empty={!!data && data.rows.length === 0} emptyText="No verified points yet. Rankings appear once the first submissions are approved.">
            {data && (
              <>
                {data.page === 1 && data.rows.length >= 3 && (
                  <View style={styles.podium}>
                    {[1, 0, 2].map((i) => {
                      const r = data.rows[i];
                      const medal = MEDALS[i];
                      return (
                        <View key={r.rank} style={[styles.podiumCol, i === 0 && { marginTop: 0 }]}>
                          <Pop delay={700 + (i === 0 ? 400 : i === 1 ? 200 : 0)}>
                            <View style={[styles.medal, { backgroundColor: medal.bg, borderColor: medal.ring }]}>
                              <Text style={[styles.medalText, { color: medal.ink }]}>{r.rank}</Text>
                            </View>
                          </Pop>
                          <Text style={styles.podiumName} numberOfLines={1}>{r.name}</Text>
                          <Text style={styles.podiumSub} numberOfLines={1}>{r.college}</Text>
                          <RiseBlock height={[96, 72, 56][i]} delay={i === 0 ? 400 : i === 1 ? 200 : 0} style={[styles.podiumBlock, { backgroundColor: medal.bg }]}>
                            <CountUp value={r.points} style={[styles.podiumPts, { color: medal.ink }]} />
                            <Text style={[styles.podiumUnit, { color: medal.ink }]}>{r.points === 1 ? 'pt' : 'pts'}</Text>
                          </RiseBlock>
                        </View>
                      );
                    })}
                  </View>
                )}
                <View style={styles.table} accessibilityRole="list">
                  <View style={[styles.tr, styles.th]}>
                    <Text style={[styles.cRank, styles.thText, { textAlign: 'center' }]}>#</Text>
                    <Text style={[styles.cName, styles.thText]}>Participant</Text>
                    {!isPhone && <Text style={[styles.cCollege, styles.thText]}>College</Text>}
                    {!isPhone && <Text style={[styles.cCity, styles.thText]}>City</Text>}
                    <Text style={[styles.cPts, styles.thText]}>Points</Text>
                  </View>
                  {data.rows.map((r, idx) => (
                    <FadeIn key={r.rank} delay={Math.min(idx, 12) * 50} distance={10} style={[styles.tr, r.rank <= 3 && styles.top3]}>
                      {/* Every rank sits in the same badge, centred in its column, so the numbers
                          line up (KAR-843). Ranks 1-3 wear the podium's medal colours (gold, silver,
                          bronze); the rest are green. A badge widens into a pill for 100 and above. */}
                      <View style={styles.cRank} accessibilityLabel={`Rank ${r.rank}`}>
                        <View style={[styles.rankBadge, r.rank <= 3 ? { backgroundColor: MEDALS[r.rank - 1].bg, borderColor: MEDALS[r.rank - 1].ring } : styles.rankBadgeGreen]}>
                          <Text style={[styles.rankBadgeText, { color: r.rank <= 3 ? MEDALS[r.rank - 1].ink : colors.primary }]}>{r.rank}</Text>
                        </View>
                      </View>
                      <View style={styles.cName}>
                        <Text style={styles.name} numberOfLines={1}>{r.name}</Text>
                        {isPhone && <Text style={styles.sub} numberOfLines={1}>{[r.college, r.city].filter(Boolean).join(' · ')}</Text>}
                      </View>
                      {!isPhone && <Text style={[styles.cCollege, styles.cell]} numberOfLines={1}>{r.college}</Text>}
                      {!isPhone && <Text style={[styles.cCity, styles.cell]} numberOfLines={1}>{r.city}</Text>}
                      <Text style={[styles.cPts, styles.pts]}>{r.points}</Text>
                    </FadeIn>
                  ))}
                </View>
                <View style={styles.pager}>
                  <TouchableOpacity disabled={page <= 1} onPress={() => setPage(page - 1)} style={[styles.pageBtn, page <= 1 && { opacity: 0.4 }]} accessibilityLabel="Previous page">
                    <ChevronLeft size={18} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={styles.sub}>Page {data.page} of {data.pages} · {data.total.toLocaleString('en-IN')} ranked</Text>
                  <TouchableOpacity disabled={page >= data.pages} onPress={() => setPage(page + 1)} style={[styles.pageBtn, page >= data.pages && { opacity: 0.4 }]} accessibilityLabel="Next page">
                    <ChevronRight size={18} color={colors.text} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.sub}>Updated {fmtDate(data.updatedAt, true)}. Only first names and initials are shown.</Text>
              </>
            )}
          </StateView>
        </View>
        {Platform.OS === 'web' && <WebFooter />}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A podium step that grows up from the floor. */
function RiseBlock({ height, delay, style, children }: { height: number; delay: number; style: any; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    Animated.timing(v, { toValue: 1, duration: 800, delay, easing: Easing.out(Easing.back(1.4)), useNativeDriver: false }).start();
  }, [v, delay, reduced]);
  return <Animated.View style={[style, { height: v.interpolate({ inputRange: [0, 1], outputRange: [8, height] }), overflow: 'hidden' }]}>{children}</Animated.View>;
}

const useStyles = makeStyles((c) => ({
  container: { flex: 1, backgroundColor: c.bg },
  page: { paddingHorizontal: 20, paddingBottom: 56, maxWidth: 900, width: '100%', alignSelf: 'center', flexGrow: 1, gap: 14 },
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: c.surfaceAlt, borderRadius: 12, padding: 4, alignSelf: 'flex-start', marginTop: 12 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9 },
  tabOn: { backgroundColor: c.surface },
  // The selected tab is a label: a normal arrow cursor on the web, not a hand or a text cursor.
  tabStatic: Platform.OS === 'web' ? ({ cursor: 'default', userSelect: 'none' } as any) : {},
  tabText: { fontSize: 14, fontWeight: '700', color: c.textMuted },
  tabTextOn: { color: c.text },
  days: { gap: 8 },
  dayChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  dayChipOn: { backgroundColor: c.primary, borderColor: c.primary },
  dayChipText: { fontSize: 13, fontWeight: '700', color: c.textMuted },
  dayChipTextOn: { color: c.onPrimary },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 8 },
  podiumCol: { flex: 1, alignItems: 'center', gap: 4, marginTop: 24, minWidth: 0 },
  medal: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  medalText: { fontSize: 18, fontWeight: '900' },
  podiumName: { fontSize: 14, fontWeight: '900', color: c.text, maxWidth: '100%' },
  podiumSub: { fontSize: 11, color: c.textMuted, maxWidth: '100%' },
  podiumBlock: { width: '100%', borderTopLeftRadius: 14, borderTopRightRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  podiumPts: { fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
  podiumUnit: { fontSize: 11, fontWeight: '800' },
  table: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 14, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.border, gap: 10 },
  th: { borderTopWidth: 0, backgroundColor: c.surfaceAlt, paddingVertical: 10 },
  thText: { fontSize: 11, fontWeight: '800', color: c.textMuted, letterSpacing: 0.6, textTransform: 'uppercase' },
  top3: { backgroundColor: c.primarySoft },
  cRank: { width: 44, alignItems: 'center' },
  cName: { flex: 2, minWidth: 0 },
  cCollege: { flex: 2 },
  cCity: { flex: 1 },
  cPts: { width: 60, textAlign: 'right' },
  rankBadge: { minWidth: 28, height: 28, paddingHorizontal: 6, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rankBadgeGreen: { backgroundColor: c.primarySoft, borderColor: c.primary },
  rankBadgeText: { fontSize: 13, fontWeight: '900', textAlign: 'center', fontVariant: ['tabular-nums'] },
  name: { fontSize: 15, fontWeight: '700', color: c.text },
  cell: { fontSize: 13, color: c.textMuted },
  pts: { fontSize: 16, fontWeight: '900', color: c.text, fontVariant: ['tabular-nums'] },
  sub: { fontSize: 12, color: c.textMuted },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  pageBtn: { padding: 8, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
}));
