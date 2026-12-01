import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { stepsRemote, type StepsResult } from '@/lib/ai';
import { BouncingDots, DemoBadge, GhostButton, LiveBadge, PrimaryButton } from '@/components/ui';
import { ChoreIcon } from '@/lib/icons';
import { useApp } from '@/lib/store';
import { palette, radii, type, useResponsive } from '@/lib/theme';

export default function ChoreDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { choreById, memberById, markDone, snoozeChore, deleteChore } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const chore = id ? choreById(id) : undefined;
  const [steps, setSteps] = useState<StepsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);

  // Adjusting state during render when the chore changes: the steps
  // from the previous chore must not linger, and a fresh fetch starts.
  if (chore && loadedId !== chore.id) {
    setLoadedId(chore.id);
    setSteps(null);
    setError(null);
    setLoading(true);
  }

  useEffect(() => {
    if (!chore || loadedId !== chore.id) return;
    let alive = true;
    void stepsRemote(chore)
      .then((result) => {
        if (alive) setSteps(result);
      })
      .catch(() => {
        if (alive) setError('Could not load the steps. Try again.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [chore, loadedId]);

  if (!chore) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}>
          <GhostButton label="← Back" onPress={() => router.back()} />
          <Text style={styles.display}>That chore is not on the chart.</Text>
          <Text style={styles.body}>It may have been deleted. Head back to Today and pick another card.</Text>
          <View style={styles.backCta}>
            <PrimaryButton label="Back to Today" onPress={() => router.replace('/')} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const assignee = memberById(chore.assigneeId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        {/* Cherry-red header banner — the detail takeover. */}
        <View style={styles.banner}>
          <View style={styles.bannerTop}>
            <ChoreIcon choreId={chore.id} size={32} color="#FFFFFF" background="rgba(255,255,255,0.2)" disc={64} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerName}>{chore.name}</Text>
              <Text style={styles.bannerMeta}>
                {chore.room} · {chore.minutes} min · {chore.difficulty} · effort {chore.effort}/5
              </Text>
            </View>
          </View>
          <View style={styles.bannerRow}>
            <Text style={styles.bannerAssignee}>
              On the chart for {assignee?.name ?? 'Unassigned'} · {chore.day}
              {chore.frequency === 'daily' ? ' · every day' : chore.frequency === 'twice-weekly' ? ' · twice a week' : ' · weekly'}
            </Text>
            {chore.isDemo ? <DemoBadge /> : null}
          </View>
          {chore.done ? (
            <Text style={styles.doneNote}>✓ Done — nice work. It comes back on the rota tomorrow.</Text>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>How to do it</Text>
        {loading ? (
          <BouncingDots />
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <GhostButton label="Try again" onPress={() => router.replace(`/chore/${chore.id}`)} />
          </View>
        ) : steps ? (
          <>
            <View style={styles.modeRow}>
              {steps.mode === 'live' ? <LiveBadge /> : <DemoBadge />}
              <Text style={styles.modeNote}>
                {steps.mode === 'live' ? 'Steps from the live service.' : 'Steps from the on-device demo guide.'}
              </Text>
            </View>
            {steps.steps.map((step, i) => (
              <View key={step.title} style={styles.stepCard}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDetail}>{step.detail}</Text>
                </View>
              </View>
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>You will need</Text>
        <View style={styles.toolsRow}>
          {(steps?.tools ?? chore.tools).map((tool) => (
            <View key={tool} style={styles.toolChip}>
              <Text style={styles.toolChipText}>{tool}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          {chore.done ? (
            <PrimaryButton label="Already done ✓" onPress={() => router.back()} />
          ) : (
            <>
              <PrimaryButton
                label="✓ Mark done"
                onPress={() => {
                  markDone(chore.id);
                  router.back();
                }}
              />
              <View style={styles.gap} />
              <GhostButton
                label="Snooze to tomorrow"
                onPress={() => {
                  snoozeChore(chore.id);
                  router.back();
                }}
              />
            </>
          )}
        </View>

        {!chore.isDemo ? (
          <View style={styles.deleteRow}>
            <GhostButton
              label="Delete this chore"
              onPress={() => {
                deleteChore(chore.id);
                router.back();
              }}
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  body: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  backCta: { marginTop: 18 },
  banner: {
    backgroundColor: palette.cherry,
    borderRadius: radii.card,
    padding: 20,
    marginTop: 16,
  },
  bannerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  bannerName: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 28, lineHeight: 32, color: '#FFFFFF' },
  bannerMeta: { fontSize: 14, lineHeight: 20, color: '#FDECEC', marginTop: 4 },
  bannerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14 },
  bannerAssignee: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', flex: 1 },
  doneNote: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 12 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 24, marginBottom: 12 },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  modeNote: { ...type.caption, color: palette.inkLight },
  stepCard: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 12,
  },
  stepNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.cherry,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  stepTitle: { ...type.subtitle, color: palette.ink },
  stepDetail: { ...type.body, color: palette.body, marginTop: 2 },
  toolsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toolChip: {
    backgroundColor: palette.surface,
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: palette.line,
  },
  toolChipText: { fontSize: 14, fontWeight: '700', color: palette.ink },
  errorCard: {
    backgroundColor: palette.errorSoft,
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  errorText: { color: palette.error, ...type.body },
  actions: { marginTop: 24 },
  gap: { height: 12 },
  deleteRow: { marginTop: 16, alignSelf: 'flex-start' },
});
