import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fairSplitRemote } from '@/lib/ai';
import { BouncingDots, Chip, Field, GhostButton, PrimaryButton, Stepper } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import { DIFFICULTIES, FREQUENCIES, WEEK_DAYS, type Difficulty, type Frequency, type WeekDay } from '@/lib/types';

const ROOMS = ['Kitchen', 'Living room', 'Bathroom', 'Bedroom', 'Utility room', 'Outside', 'Whole home'];

export default function NewChoreScreen() {
  const router = useRouter();
  const { addChore, members, chores, history, memberById } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [name, setName] = useState('');
  const [room, setRoom] = useState('Kitchen');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [minutes, setMinutes] = useState(15);
  const [effort, setEffort] = useState(2);
  const [toolsText, setToolsText] = useState('');
  const [frequency, setFrequency] = useState<Frequency>('weekly');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id ?? 'you');
  const [day, setDay] = useState<WeekDay>('Mon');
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const suggestAssignee = async () => {
    setSuggesting(true);
    setSuggestion(null);
    try {
      const historyMinutes = history
        .filter((h) => h.kind === 'done' && h.memberId)
        .map((h) => ({ memberId: h.memberId as string, minutes: h.minutes }));
      const draft = {
        id: 'draft',
        name: name.trim() || 'New chore',
        room,
        difficulty,
        minutes,
        effort,
        tools: [],
        frequency,
        assigneeId,
        day,
        done: false,
        doneAt: null,
        snoozedTo: null,
        isDemo: false,
      };
      const result = await fairSplitRemote(members, [...chores, draft], historyMinutes);
      const pick = result.assignments.find((a) => a.choreId === 'draft');
      if (pick) {
        setAssigneeId(pick.memberId);
        const member = memberById(pick.memberId);
        setSuggestion(
          `${member?.name ?? 'Someone'} — ${pick.reason} (fairness ${result.fairnessScore}/100, ${result.mode === 'live' ? 'live' : 'demo'} split)`,
        );
      } else {
        setSuggestion('No suggestion right now — pick whoever is free.');
      }
    } finally {
      setSuggesting(false);
    }
  };

  const save = () => {
    if (!name.trim()) {
      setError('Give the chore a name — “Wipe the hob” beats “thing in the kitchen”.');
      return;
    }
    const tools = toolsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const chore = addChore({
      name: name.trim(),
      room,
      difficulty,
      minutes,
      effort,
      tools,
      frequency,
      assigneeId,
      day,
    });
    router.replace(`/chore/${chore.id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.kicker}>NEW CHORE</Text>
        <Text style={styles.display}>Put it on the chart.</Text>
        <Text style={styles.intro}>
          One chore, one owner, one day. The fair split can suggest the owner if you are not sure who should take it.
        </Text>

        <Field label="Chore name" placeholder="Wipe the hob, mop the hall…" value={name} onChangeText={setName} />
        <Field label="Tools (comma separated, optional)" placeholder="Sponge, spray, cloth" value={toolsText} onChangeText={setToolsText} />

        <Text style={styles.sectionTitle}>Room</Text>
        <View style={styles.chipRow}>
          {ROOMS.map((r) => (
            <Chip key={r} label={r} selected={room === r} onPress={() => setRoom(r)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Difficulty</Text>
        <View style={styles.chipRow}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d.id} label={`${d.label} — ${d.blurb}`} selected={difficulty === d.id} onPress={() => setDifficulty(d.id)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Time and effort</Text>
        <View style={styles.stepperRow}>
          <Stepper label="minutes" value={minutes} onChange={setMinutes} min={5} max={120} step={5} format={(v) => `${v} min`} />
          <Stepper label="effort / 5" value={effort} onChange={setEffort} min={1} max={5} />
        </View>

        <Text style={styles.sectionTitle}>How often</Text>
        <View style={styles.chipRow}>
          {FREQUENCIES.map((f) => (
            <Chip key={f.id} label={f.label} selected={frequency === f.id} onPress={() => setFrequency(f.id)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Day of the week</Text>
        <View style={styles.chipRow}>
          {WEEK_DAYS.map((d) => (
            <Chip key={d} label={d} selected={day === d} onPress={() => setDay(d)} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Who does it</Text>
        <View style={styles.chipRow}>
          {members.map((m) => (
            <Chip key={m.id} label={m.name} selected={assigneeId === m.id} onPress={() => setAssigneeId(m.id)} />
          ))}
        </View>
        {suggesting ? (
          <BouncingDots />
        ) : (
          <GhostButton label="✦ Suggest fair assignee" onPress={() => void suggestAssignee()} />
        )}
        {suggestion ? <Text style={styles.suggestion}>{suggestion}</Text> : null}

        <View style={styles.saveRow}>
          <PrimaryButton label="Add to the rota" onPress={save} />
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.cherry, marginTop: 16, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  intro: { ...type.body, color: palette.inkSoft, marginTop: 8 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 20, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  stepperRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  suggestion: { ...type.body, color: palette.sageDeep, marginTop: 12 },
  saveRow: { marginTop: 24 },
  errorText: { color: palette.error, ...type.body, marginTop: 14 },
});
