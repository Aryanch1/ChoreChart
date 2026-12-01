import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GhostButton, PrimaryButton } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';

export default function HistoryScreen() {
  const router = useRouter();
  const { history, clearHistory, redoChore, choreById, memberById } = useApp();
  const { pad, contentMaxWidth } = useResponsive();

  const doneEntries = history.filter((h) => h.kind === 'done');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.display}>History</Text>
        <Text style={styles.intro}>
          Every chore the household has finished, snoozed, or re-dealt. Tap Re-do to put a finished chore straight back on the rota.
        </Text>

        {history.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nothing here yet.</Text>
            <Text style={styles.emptyBody}>
              Finish a chore from the Today deck and it will show up here — with a one-tap Re-do when the same job comes round again.
            </Text>
            <View style={styles.emptyCta}>
              <PrimaryButton label="Go to Today" onPress={() => router.replace('/')} />
            </View>
          </View>
        ) : (
          <>
            {doneEntries.length === 0 ? (
              <Text style={styles.emptyText}>No finished chores yet — snoozes and splits are below.</Text>
            ) : (
              doneEntries.map((h) => {
                const chore = h.choreId ? choreById(h.choreId) : undefined;
                const member = h.memberId ? memberById(h.memberId) : undefined;
                return (
                  <View key={h.id} style={styles.row}>
                    <View style={styles.tick}>
                      <Text style={styles.tickText}>✓</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{h.title}</Text>
                      <Text style={styles.rowMeta}>
                        {new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        {member ? ` · ${member.name}` : ''}
                        {h.minutes > 0 ? ` · ${h.minutes} min` : ''}
                      </Text>
                    </View>
                    {chore ? (
                      <Pressable onPress={() => redoChore(chore.id)} accessibilityRole="button">
                        <Text style={styles.redoText}>Re-do</Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })
            )}
            {history.filter((h) => h.kind !== 'done').map((h) => (
              <View key={h.id} style={[styles.row, styles.rowQuiet]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{h.title}</Text>
                  <Text style={styles.rowMeta}>
                    {new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Text>
                </View>
                {h.choreId ? (
                  <Pressable onPress={() => router.push(`/chore/${h.choreId}`)} accessibilityRole="button">
                    <Text style={styles.redoText}>Open →</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
            <View style={styles.clearRow}>
              <GhostButton label="Clear history" onPress={clearHistory} />
            </View>
          </>
        )}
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
  emptyCard: {
    backgroundColor: palette.surface,
    borderRadius: 30,
    padding: 24,
    borderWidth: 1,
    borderColor: palette.line,
    marginTop: 18,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { ...type.title, color: palette.ink, textAlign: 'center' },
  emptyBody: { ...type.body, color: palette.inkSoft, textAlign: 'center' },
  emptyCta: { marginTop: 8 },
  emptyText: { ...type.body, color: palette.inkSoft, marginTop: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 12,
  },
  rowQuiet: { opacity: 0.75 },
  tick: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: palette.sageSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickText: { color: palette.sageDeep, fontSize: 16, fontWeight: '800' },
  rowTitle: { ...type.subtitle, color: palette.ink },
  rowMeta: { ...type.body, color: palette.inkSoft, marginTop: 2 },
  redoText: { ...type.bodyStrong, color: palette.cherry },
  clearRow: { marginTop: 18, alignSelf: 'flex-start' },
});
