import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GhostButton } from '@/components/ui';
import { palette, type, useResponsive } from '@/lib/theme';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Do it now, not later',
    body: 'A chore done the moment you see it takes half the time of a chore done after three days of looking at it. The deck is built for that: Done or Snooze, then move on.',
  },
  {
    title: 'Snooze is not skip',
    body: 'Snoozing moves a chore to tomorrow, it does not delete it. If the same chore gets snoozed three days running, it is not a chore problem — it is a rota problem. Re-deal the week with the fair split.',
  },
  {
    title: 'Clean top to bottom',
    body: 'Dust and dirt fall down, so work down: shelves and surfaces first, floors last. Vacuuming before wiping means wiping twice.',
  },
  {
    title: 'One room, one pass',
    body: 'Finish a room before starting the next. A half-clean house feels worse than a dirty one, and the rota only counts a chore done when it is fully done.',
  },
  {
    title: 'The fair split is the argument-ender',
    body: 'When the rota feels unfair, do not argue about who did what — run the AI Fair Split. It counts minutes and effort, not memories, and shows its reason for every assignment.',
  },
  {
    title: 'ChoreChart steps are a starting point',
    body: 'The how-to steps in this app are a starting point built from the chore, its difficulty and its time. Trust your own judgment over any guide — and if a chore needs a pro (gas, electrics, heights), call one.',
  },
];

export default function HelpScreen() {
  const router = useRouter();
  const { pad, contentMaxWidth } = useResponsive();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.display}>Chore help</Text>
        <Text style={styles.intro}>Six habits that keep a shared house fair — and clean.</Text>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text style={styles.cardTitle}>{s.title}</Text>
            <Text style={styles.cardBody}>{s.body}</Text>
          </View>
        ))}
        <Text style={styles.footnote}>
          ChoreChart never stores payment details. The rota is yours — add, delete and re-deal it freely.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 6 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardTitle: { ...type.subtitle, color: palette.ink },
  cardBody: { ...type.body, color: palette.body, marginTop: 6 },
  footnote: { ...type.caption, color: palette.inkLight, marginTop: 18 },
});
