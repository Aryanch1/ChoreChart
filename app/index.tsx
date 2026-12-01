import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeInUp,
  SlideOutRight,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomTabs,
  BouncingDots,
  DemoBadge,
  GhostButton,
  LiveBadge,
  Pinwheel,
  PrimaryButton,
  ProgressPill,
} from '@/components/ui';
import { ChoreIcon } from '@/lib/icons';
import { useApp } from '@/lib/store';
import { palette, radii, shadows, type, useResponsive } from '@/lib/theme';
import {
  householdAverageLoad,
  memberLoads,
  todayDay,
  type Chore,
} from '@/lib/types';

function effortDots(effort: number): string {
  return '●'.repeat(Math.max(1, Math.min(5, effort))) + '○'.repeat(5 - Math.max(1, Math.min(5, effort)));
}

function DeckCard({
  chore,
  assigneeName,
  onDone,
  onSnooze,
  onOpen,
}: {
  chore: Chore;
  assigneeName: string;
  onDone: () => void;
  onSnooze: () => void;
  onOpen: () => void;
}) {
  return (
    <View style={[styles.deckCard, shadows.card]}>
      <View style={styles.deckTop}>
        <ChoreIcon choreId={chore.id} />
        <View style={{ flex: 1 }}>
          <Text style={styles.deckName}>{chore.name}</Text>
          <Text style={styles.deckMeta}>
            {chore.room} · {chore.minutes} min · {chore.difficulty}
          </Text>
          <Text style={styles.deckMeta}>Effort {effortDots(chore.effort)}</Text>
        </View>
        {chore.isDemo ? <DemoBadge /> : null}
      </View>
      <View style={styles.assigneeRow}>
        <Text style={styles.assigneeLabel}>On the chart for</Text>
        <Text style={styles.assigneeName}>{assigneeName}</Text>
      </View>
      <View style={styles.deckActions}>
        <View style={styles.doneWrap}>
          <PrimaryButton label="✓ Done" onPress={onDone} />
        </View>
        <GhostButton label="Snooze" onPress={onSnooze} />
      </View>
      <Pressable onPress={onOpen} accessibilityRole="button" style={styles.howLink}>
        <Text style={styles.howLinkText}>How to do it →</Text>
      </Pressable>
    </View>
  );
}

export default function TodayScreen() {
  const router = useRouter();
  const {
    members,
    chores,
    todayDeck,
    doneToday,
    history,
    showDemoData,
    splitResult,
    splitBusy,
    requestSplit,
    applySplit,
    markDone,
    snoozeChore,
    memberById,
  } = useApp();
  const { pad, contentMaxWidth, twoPane } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const [splitApplied, setSplitApplied] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 900);
  }, []);

  const totalToday = doneToday + todayDeck.length;
  const loads = memberLoads(members, chores);
  const average = householdAverageLoad(members, chores);
  const maxLoad = Math.max(1, ...loads.map((l) => l.minutes));

  const deck = (
    <View style={styles.deckArea}>
      {todayDeck.length === 0 ? (
        <View style={[styles.emptyCard, shadows.card]}>
          <Pinwheel active={false} progress={1} />
          <Text style={styles.emptyTitle}>All done for today.</Text>
          <Text style={styles.emptyBody}>
            Every chore on the chart is finished. The wheel is parked until tomorrow — enjoy the quiet kitchen.
          </Text>
          <View style={styles.emptyCta}>
            <GhostButton label="See the week plan" onPress={() => router.push('/week')} />
          </View>
        </View>
      ) : (
        <View style={styles.stack}>
          {/* Peeking cards behind the top one. */}
          {todayDeck[1] ? (
            <View style={[styles.peekCard, styles.peekSecond]}>
              <Text style={styles.peekName}>{todayDeck[1].name}</Text>
              <Text style={styles.peekMeta}>{memberById(todayDeck[1].assigneeId)?.name ?? ''} · {todayDeck[1].minutes} min</Text>
            </View>
          ) : null}
          {todayDeck[2] ? (
            <View style={[styles.peekCard, styles.peekThird]}>
              <Text style={styles.peekName}>{todayDeck[2].name}</Text>
            </View>
          ) : null}
          <Animated.View
            key={todayDeck[0].id}
            entering={FadeInUp.springify().damping(16).stiffness(220)}
            exiting={SlideOutRight.duration(220)}
            style={styles.topCard}
          >
            <DeckCard
              chore={todayDeck[0]}
              assigneeName={memberById(todayDeck[0].assigneeId)?.name ?? 'Unassigned'}
              onDone={() => markDone(todayDeck[0].id)}
              onSnooze={() => snoozeChore(todayDeck[0].id)}
              onOpen={() => router.push(`/chore/${todayDeck[0].id}`)}
            />
          </Animated.View>
        </View>
      )}
      {todayDeck.length > 1 ? (
        <Text style={styles.deckCount}>
          {todayDeck.length} {todayDeck.length === 1 ? 'chore' : 'chores'} left today — tap Done or Snooze to move on.
        </Text>
      ) : null}
    </View>
  );

  const fairnessStrip = (
    <View>
      <Text style={styles.sectionTitle}>Fairness snapshot</Text>
      <View style={styles.stripCard}>
        {loads.map(({ member, minutes }) => {
          const diff = Math.round(minutes - average);
          return (
            <View key={member.id} style={styles.stripRow}>
              <Text style={styles.stripName}>{member.name}</Text>
              <View style={styles.stripBarTrack}>
                <View style={[styles.stripBarFill, { width: `${Math.round((minutes / maxLoad) * 100)}%` }]} />
              </View>
              <Text style={styles.stripMinutes}>{minutes} min</Text>
              <Text style={[styles.stripDiff, diff > 0 ? styles.stripOver : styles.stripUnder]}>
                {diff === 0 ? 'on avg' : diff > 0 ? `+${diff}` : `${diff}`}
              </Text>
            </View>
          );
        })}
        <Text style={styles.stripNote}>
          Household average is {Math.round(average)} min this week. Green bars are the load — nobody should carry the whole house.
        </Text>
      </View>
    </View>
  );

  const splitCard = (
    <View>
      <Text style={styles.sectionTitle}>AI Fair Split</Text>
      <View style={styles.splitCard}>
        <Text style={styles.splitTitle}>This week, fairly split.</Text>
        <Text style={styles.splitBody}>
          The split looks at every chore, every member, and what everyone has already done — then deals the week so nobody carries more than their share.
        </Text>
        {splitBusy ? (
          <BouncingDots />
        ) : (
          <PrimaryButton
            label="Suggest this week's fair split"
            onPress={() => {
              setSplitApplied(false);
              void requestSplit();
            }}
          />
        )}
        {splitResult ? (
          <View style={styles.splitResult}>
            <View style={styles.splitScoreRow}>
              <Text style={styles.splitScore}>{splitResult.fairnessScore}</Text>
              <View>
                <Text style={styles.splitScoreLabel}>fairness score / 100</Text>
                {splitResult.mode === 'live' ? <LiveBadge /> : <DemoBadge />}
              </View>
            </View>
            {splitResult.assignments.map((a) => {
              const chore = chores.find((c) => c.id === a.choreId);
              const member = memberById(a.memberId);
              if (!chore || !member) return null;
              return (
                <View key={a.choreId} style={styles.splitRow}>
                  <Text style={styles.splitRowTitle}>
                    {chore.name} → {member.name}
                  </Text>
                  <Text style={styles.splitRowReason}>{a.reason}</Text>
                </View>
              );
            })}
            {splitApplied ? (
              <Text style={styles.splitApplied}>Applied — the rota is updated.</Text>
            ) : (
              <PrimaryButton
                label="Apply this split"
                onPress={() => {
                  applySplit();
                  setSplitApplied(true);
                }}
              />
            )}
          </View>
        ) : null}
      </View>
    </View>
  );

  const content = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.cherry} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>CHORECHART · MAPLE STREET FLAT</Text>
          <Text style={styles.display}>Today on the chart.</Text>
          <Text style={styles.dateLine}>
            {todayDay()} · {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}
          </Text>
        </View>
        {Platform.OS === 'web' ? (
          <Pressable onPress={onRefresh} accessibilityRole="button" style={styles.refreshBtn}>
            <Pinwheel active={refreshing} progress={refreshing ? 0 : 0.25} />
            <Text style={styles.refreshLabel}>Refresh</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.pillWrap}>
        <ProgressPill done={doneToday} total={totalToday} />
      </View>

      {twoPane ? (
        <View style={styles.twoPane}>
          <View style={styles.paneMain}>{deck}</View>
          <View style={styles.paneSide}>
            {fairnessStrip}
            {splitCard}
          </View>
        </View>
      ) : (
        <>
          {deck}
          {fairnessStrip}
          {splitCard}
        </>
      )}

      {showDemoData ? (
        <Text style={styles.demoNote}>Demo household “Maple Street Flat” is labelled DEMO. Clear it in Settings any time.</Text>
      ) : null}

      <View style={styles.newCta}>
        <PrimaryButton label="+ Add a chore" onPress={() => router.push('/new')} />
      </View>

      <Text style={styles.sectionTitle}>Recent activity</Text>
      {history.length === 0 ? (
        <Text style={styles.emptyText}>Nothing yet — done and snoozed chores will show up here.</Text>
      ) : (
        history.slice(0, 5).map((h) => (
          <View key={h.id} style={styles.historyRow}>
            <Text style={styles.historyDot}>✓</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.historyTitle}>{h.title}</Text>
              <Text style={styles.historyMeta}>
                {new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                {h.minutes > 0 ? ` · ${h.minutes} min` : ''}
              </Text>
            </View>
            {h.choreId ? (
              <Pressable onPress={() => router.push(`/chore/${h.choreId}`)} accessibilityRole="button">
                <Text style={styles.historyOpen}>Open →</Text>
              </Pressable>
            ) : null}
          </View>
        ))
      )}
      <View style={styles.historyLink}>
        <GhostButton label="Full history" onPress={() => router.push('/history')} />
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {content}
      <BottomTabs current="/" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kicker: { ...type.label, color: palette.cherry, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  dateLine: { ...type.body, color: palette.inkSoft, marginTop: 4 },
  refreshBtn: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 2,
  },
  refreshLabel: { fontSize: 11, fontWeight: '700', color: palette.inkSoft },
  pillWrap: { marginTop: 16 },
  deckArea: { marginTop: 18 },
  stack: { position: 'relative' },
  topCard: { zIndex: 3 },
  peekCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: 64,
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 16,
    paddingBottom: 8,
    justifyContent: 'flex-end',
    zIndex: 1,
  },
  peekSecond: { bottom: -18, opacity: 0.9, zIndex: 2 },
  peekThird: { left: 24, right: 24, bottom: -32, opacity: 0.6, zIndex: 1 },
  peekName: { ...type.subtitle, color: palette.ink },
  peekMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  deckCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.line,
  },
  deckTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  deckName: { fontFamily: 'Baloo2_700Bold', fontSize: 24, lineHeight: 28, color: palette.ink },
  deckMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  assigneeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 },
  assigneeLabel: { ...type.body, color: palette.inkSoft },
  assigneeName: { ...type.bodyStrong, color: palette.cherry },
  deckActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16, alignItems: 'center' },
  doneWrap: { flex: 1, minWidth: 160 },
  howLink: { marginTop: 14, alignSelf: 'flex-start' },
  howLinkText: { ...type.bodyStrong, color: palette.cherry },
  deckCount: { ...type.caption, color: palette.inkLight, marginTop: 48, textAlign: 'center' },
  emptyCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 24,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { ...type.title, color: palette.ink, textAlign: 'center' },
  emptyBody: { ...type.body, color: palette.inkSoft, textAlign: 'center' },
  emptyCta: { marginTop: 8 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 26, marginBottom: 12 },
  stripCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.line,
  },
  stripRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  stripName: { width: 56, ...type.bodyStrong, color: palette.ink },
  stripBarTrack: { flex: 1, height: 12, backgroundColor: palette.groundDeep, borderRadius: 999, overflow: 'hidden' },
  stripBarFill: { height: '100%', backgroundColor: palette.sage, borderRadius: 999 },
  stripMinutes: { width: 52, ...type.caption, color: palette.inkSoft, textAlign: 'right' },
  stripDiff: { width: 44, ...type.caption, textAlign: 'right' },
  stripOver: { color: palette.warn },
  stripUnder: { color: palette.sageDeep },
  stripNote: { ...type.caption, color: palette.inkLight, marginTop: 4 },
  splitCard: {
    backgroundColor: palette.cherryPale,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.cherrySoft,
    gap: 12,
  },
  splitTitle: { ...type.title, color: palette.ink },
  splitBody: { ...type.body, color: palette.body },
  splitResult: { gap: 10, marginTop: 4 },
  splitScoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  splitScore: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 56, lineHeight: 58, color: palette.cherry },
  splitScoreLabel: { ...type.caption, color: palette.inkLight, textTransform: 'uppercase' },
  splitRow: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  splitRowTitle: { ...type.bodyStrong, color: palette.ink },
  splitRowReason: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  splitApplied: { ...type.bodyStrong, color: palette.sageDeep, textAlign: 'center' },
  demoNote: { ...type.caption, color: palette.inkLight, marginTop: 16 },
  newCta: { marginTop: 18 },
  twoPane: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  paneMain: { flex: 1.2, minWidth: 0 },
  paneSide: { flex: 1, minWidth: 0 },
  emptyText: { ...type.body, color: palette.inkSoft },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 12,
  },
  historyDot: { fontSize: 16, color: palette.sageDeep, fontWeight: '800' },
  historyTitle: { ...type.subtitle, color: palette.ink },
  historyMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  historyOpen: { ...type.bodyStrong, color: palette.cherry },
  historyLink: { marginTop: 6, alignSelf: 'flex-start' },
});
