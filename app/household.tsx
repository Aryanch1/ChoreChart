import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabs, GhostButton } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, radii, type, useResponsive } from '@/lib/theme';
import { householdAverageLoad, memberLoads } from '@/lib/types';

const MEMBER_COLORS = [palette.cherry, palette.sage, '#E8A33D', '#7C9EB2'] as const;

export default function HouseholdScreen() {
  const router = useRouter();
  const { members, chores, history } = useApp();
  const { pad, contentMaxWidth, columns } = useResponsive();

  const loads = memberLoads(members, chores);
  const average = householdAverageLoad(members, chores);
  const maxLoad = Math.max(1, ...loads.map((l) => l.minutes));
  const totalMinutes = chores.reduce((sum, c) => sum + c.minutes, 0);
  const doneMinutes = history
    .filter((h) => h.kind === 'done')
    .reduce((sum, h) => sum + h.minutes, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>HOUSEHOLD · MAPLE STREET FLAT</Text>
        <Text style={styles.display}>Who carries what.</Text>
        <Text style={styles.intro}>
          {members.length} people, {totalMinutes} minutes of chores on the rota this week — {Math.round(average)} minutes each if it were perfectly fair.
          {doneMinutes > 0 ? ` ${doneMinutes} minutes already done.` : ''}
        </Text>

        <View style={[styles.grid, columns > 1 && styles.gridWide]}>
          {loads.map(({ member, minutes }, i) => {
            const diff = Math.round(minutes - average);
            const doneByMember = history.filter((h) => h.kind === 'done' && h.memberId === member.id).length;
            return (
              <View key={member.id} style={[styles.memberCard, columns > 1 && styles.memberCardWide]}>
                <View style={styles.memberTop}>
                  <View style={[styles.avatar, { backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length] }]}>
                    <Text style={styles.avatarLetter}>{member.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={styles.memberMeta}>
                      {minutes} min this week · {doneByMember} {doneByMember === 1 ? 'chore' : 'chores'} done
                    </Text>
                  </View>
                  <View style={styles.streakPill}>
                    <Text style={styles.streakNumber}>{member.streak}</Text>
                    <Text style={styles.streakLabel}>day streak</Text>
                  </View>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.round((minutes / maxLoad) * 100)}%`, backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length] },
                    ]}
                  />
                </View>
                <Text style={[styles.diffText, diff > 0 ? styles.diffOver : styles.diffUnder]}>
                  {diff === 0
                    ? 'Right on the household average.'
                    : diff > 0
                      ? `${diff} min over the household average — time to deal them a lighter week.`
                      : `${-diff} min under the household average — room for one more chore.`}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.fairCard}>
          <Text style={styles.fairTitle}>Fairness is the whole point.</Text>
          <Text style={styles.fairBody}>
            The bars above are minutes assigned this week against the household average. When one bar towers over the rest, the AI Fair Split on the Today screen re-deals the week — heaviest chores first, to whoever has carried the least.
          </Text>
          <GhostButton label="Get a fair split" onPress={() => router.replace('/')} />
        </View>

        <Text style={styles.sectionTitle}>How streaks work</Text>
        <Text style={styles.body}>
          A streak counts consecutive days with at least one chore done. Miss a day and the streak resets to zero — the chart forgives, but it does not forget.
        </Text>
      </ScrollView>
      <BottomTabs current="/household" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.cherry, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  grid: { marginTop: 18, gap: 12 },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap' },
  memberCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.line,
  },
  memberCardWide: { flex: 1, minWidth: 280 },
  memberTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  memberName: { fontFamily: 'Baloo2_700Bold', fontSize: 22, lineHeight: 26, color: palette.ink },
  memberMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  streakPill: {
    backgroundColor: palette.sageSoft,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  streakNumber: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 22, lineHeight: 24, color: palette.sageDeep },
  streakLabel: { fontSize: 10, fontWeight: '700', color: palette.sageDeep, textTransform: 'uppercase' },
  barTrack: {
    height: 14,
    backgroundColor: palette.groundDeep,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 16,
  },
  barFill: { height: '100%', borderRadius: 999 },
  diffText: { ...type.body, marginTop: 10 },
  diffOver: { color: palette.warn },
  diffUnder: { color: palette.sageDeep },
  fairCard: {
    backgroundColor: palette.cherryPale,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.cherrySoft,
    marginTop: 20,
    gap: 10,
  },
  fairTitle: { ...type.title, color: palette.ink },
  fairBody: { ...type.body, color: palette.body },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 24, marginBottom: 10 },
  body: { ...type.body, color: palette.body },
});
