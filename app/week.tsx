import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabs, DemoBadge, PrimaryButton } from '@/components/ui';
import { ChoreIcon } from '@/lib/icons';
import { useApp } from '@/lib/store';
import { palette, radii, type, useResponsive } from '@/lib/theme';
import { WEEK_DAYS, todayDay, type WeekDay } from '@/lib/types';

export default function WeekScreen() {
  const router = useRouter();
  const { chores, memberById } = useApp();
  const { pad, contentMaxWidth, columns } = useResponsive();
  const today = todayDay();

  const choresForDay = (day: WeekDay) =>
    chores.filter((c) => c.day === day || (c.frequency === 'daily' && !c.done));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>WEEK PLAN</Text>
        <Text style={styles.display}>The week, pinned up.</Text>
        <Text style={styles.intro}>
          Every chore has a day and an owner. Tap a chip to open the chore and see how to do it.
        </Text>

        <View style={[styles.daysGrid, columns > 1 && styles.daysGridWide]}>
          {WEEK_DAYS.map((day) => {
            const dayChores = choresForDay(day);
            const isToday = day === today;
            return (
              <View key={day} style={[styles.dayCard, isToday ? styles.dayCardToday : undefined, columns > 1 && styles.dayCardWide]}>
                <View style={styles.dayHeader}>
                  <Text style={[styles.dayName, isToday ? styles.dayNameToday : undefined]}>{day}</Text>
                  {isToday ? <Text style={styles.todayPill}>TODAY</Text> : null}
                </View>
                {dayChores.length === 0 ? (
                  <Text style={styles.dayEmpty}>Nothing pinned — a free day.</Text>
                ) : (
                  dayChores.map((chore) => {
                    const member = memberById(chore.assigneeId);
                    return (
                      <Pressable
                        key={chore.id}
                        onPress={() => router.push(`/chore/${chore.id}`)}
                        accessibilityRole="button"
                        style={[styles.choreChip, chore.done ? styles.choreChipDone : undefined]}
                      >
                        <ChoreIcon choreId={chore.id} size={18} disc={36} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.choreName, chore.done ? styles.choreNameDone : undefined]}>
                            {chore.done ? '✓ ' : ''}{chore.name}
                          </Text>
                          <Text style={styles.choreMeta}>
                            {member?.name ?? 'Unassigned'} · {chore.minutes} min
                            {chore.frequency === 'daily' ? ' · daily' : ''}
                          </Text>
                        </View>
                        {chore.isDemo ? <DemoBadge /> : null}
                      </Pressable>
                    );
                  })
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.addCta}>
          <PrimaryButton label="+ Add a chore" onPress={() => router.push('/new')} />
        </View>
      </ScrollView>
      <BottomTabs current="/week" />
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
  daysGrid: { marginTop: 18, gap: 12 },
  daysGridWide: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCard: {
    backgroundColor: palette.surface,
    borderRadius: radii.card,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  dayCardWide: { flex: 1, minWidth: 280 },
  dayCardToday: { borderColor: palette.cherry, borderWidth: 2 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  dayName: { fontFamily: 'Baloo2_700Bold', fontSize: 22, color: palette.ink },
  dayNameToday: { color: palette.cherry },
  todayPill: {
    backgroundColor: palette.cherry,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 8,
    overflow: 'hidden',
  },
  dayEmpty: { ...type.body, color: palette.inkLight },
  choreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.ground,
    borderRadius: 18,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  choreChipDone: { opacity: 0.6 },
  choreName: { ...type.bodyStrong, color: palette.ink },
  choreNameDone: { textDecorationLine: 'line-through' },
  choreMeta: { ...type.body, color: palette.inkSoft, marginTop: 1 },
  addCta: { marginTop: 18 },
});
