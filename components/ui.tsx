import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PinwheelMark } from '@/lib/icons';
import { palette, radii, shadows, type } from '@/lib/theme';

/** Two-layer frosted glass: outer view carries background + shadow, inner overflow:hidden view clips the BlurView. A bare BlurView paints a hard white plate on Android. */
export function GlassCard({
  children,
  style,
  tint = 'light',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  tint?: 'light' | 'dark';
}) {
  return (
    <View style={[styles.glassOuter, style]}>
      <View style={styles.glassClip}>
        <BlurView
          intensity={tint === 'dark' ? 40 : 18}
          tint={tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.glassInner}>{children}</View>
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[animated, { opacity: disabled ? 0.55 : 1 }]}>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        disabled={disabled}
        accessibilityRole="button"
      >
        <LinearGradient
          colors={[palette.cherry, palette.cherryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.primaryButton, shadows.glow]}
        >
          <Text style={styles.primaryButtonText}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function GhostButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        accessibilityRole="button"
        style={styles.ghostButton}
      >
        <Text style={styles.ghostButtonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={() => {
          scale.value = withSpring(1.12, { damping: 8, stiffness: 400 }, () => {
            scale.value = withSpring(1, { damping: 10, stiffness: 300 });
          });
          onPress();
        }}
        accessibilityRole="button"
        style={[styles.chip, selected ? styles.chipSelected : styles.chipPlain]}
      >
        <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextPlain]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.field}
        placeholderTextColor={palette.muted}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

/** Circular +/- stepper with a value in the middle. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
}) {
  return (
    <View style={styles.stepperRow}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - step))}
        accessibilityRole="button"
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <View style={styles.stepValueWrap}>
        <Text style={styles.stepValue}>{format ? format(value) : String(value)}</Text>
        <Text style={styles.stepLabel}>{label}</Text>
      </View>
      <Pressable
        onPress={() => onChange(Math.min(max, value + step))}
        accessibilityRole="button"
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

/** Bouncing-dots loading state — never a frozen button or a stock spinner. */
export function BouncingDots({ color = palette.cherry }: { color?: string }) {
  const d1 = useSharedValue(0);
  const d2 = useSharedValue(0);
  const d3 = useSharedValue(0);
  useEffect(() => {
    d1.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d2.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d3.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
  }, [d1, d2, d3]);
  const s1 = useAnimatedStyle(() => ({ transform: [{ translateY: d1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ translateY: d2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ translateY: d3.value }] }));
  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { backgroundColor: color }, s1]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s2]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s3]} />
    </View>
  );
}

export function DemoBadge() {
  return (
    <View style={styles.demoBadge}>
      <Text style={styles.demoBadgeText}>DEMO</Text>
    </View>
  );
}

export function LiveBadge() {
  return (
    <View style={styles.liveBadge}>
      <Text style={styles.liveBadgeText}>LIVE AI</Text>
    </View>
  );
}

/** Today-progress pill: a cherry fill that grows as chores are done. */
export function ProgressPill({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.max(0, Math.min(100, Math.round((done / total) * 100)));
  return (
    <View style={styles.pillTrack}>
      <LinearGradient
        colors={[palette.cherry, palette.cherryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.pillFill, { width: `${pct}%` }]}
      />
      <Text style={styles.pillText}>
        {done} of {total} done today · {pct}%
      </Text>
    </View>
  );
}

/**
 * The pinwheel refresh motif. While `active` the wheel spins; while
 * pulling, `progress` (0-1) scrubs the rotation and the blades fill
 * with cherry red. On web the header refresh button replays it.
 */
export function Pinwheel({ active, progress = 0 }: { active: boolean; progress?: number }) {
  const spin = useSharedValue(0);
  useEffect(() => {
    if (active) {
      spin.value = withRepeat(withTiming(360, { duration: 900 }), -1, false);
    } else {
      spin.value = withTiming(progress * 360, { duration: 200 });
    }
  }, [active, progress, spin]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
    opacity: active || progress > 0 ? 1 : 0.5,
  }));
  return (
    <Animated.View style={style}>
      <PinwheelMark size={30} color={active || progress > 0.5 ? palette.cherry : palette.sage} />
    </Animated.View>
  );
}

/** Flat labelled bottom tab bar (Today | Week | Household | Settings). */
const TABS = [
  { route: '/', label: 'Today', icon: 'home' },
  { route: '/week', label: 'Week', icon: 'calendar-week' },
  { route: '/household', label: 'Household', icon: 'account-group' },
  { route: '/settings', label: 'Settings', icon: 'cog' },
] as const;

export function BottomTabs({ current }: { current: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(8, insets.bottom) }]}>
      {TABS.map((tab) => {
        const active = current === tab.route;
        return (
          <Pressable
            key={tab.route}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                router.replace(tab.route as never);
              }
            }}
            accessibilityRole="button"
            style={styles.tabItem}
          >
            <MaterialCommunityIcons
              name={tab.icon as keyof typeof MaterialCommunityIcons.glyphMap}
              size={24}
              color={active ? palette.cherry : palette.inkLight}
            />
            <Text style={[styles.tabLabel, active ? styles.tabLabelActive : styles.tabLabelIdle]}>
              {tab.label}
            </Text>
            {active ? <View style={styles.tabDot} /> : <View style={styles.tabDotIdle} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  glassOuter: {
    borderRadius: radii.card,
    ...shadows.card,
  },
  glassClip: {
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  glassInner: {
    padding: 18,
  },
  primaryButton: {
    borderRadius: radii.pill,
    paddingVertical: 15,
    paddingHorizontal: 26,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ghostButton: {
    borderRadius: radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  ghostButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.ink,
  },
  chip: {
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  chipPlain: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  chipSelected: {
    backgroundColor: palette.cherry,
    borderWidth: 1,
    borderColor: palette.cherry,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextPlain: { color: palette.ink },
  chipTextSelected: { color: '#FFFFFF' },
  fieldWrap: {
    marginBottom: 14,
  },
  fieldLabel: {
    ...type.label,
    color: palette.inkLight,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  field: {
    backgroundColor: palette.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 18,
    fontSize: 16,
    color: palette.ink,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 24, fontWeight: '800', color: palette.cherry },
  stepValueWrap: { alignItems: 'center', minWidth: 90 },
  stepValue: { fontFamily: 'Baloo2_800ExtraBold', fontSize: 22, color: palette.ink },
  stepLabel: { ...type.caption, color: palette.inkLight, textTransform: 'uppercase' },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  demoBadge: {
    backgroundColor: palette.ink,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: palette.cherry,
  },
  demoBadgeText: {
    color: palette.cherry,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  liveBadge: {
    backgroundColor: palette.sageDeep,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pillTrack: {
    backgroundColor: palette.groundDeep,
    borderRadius: 999,
    overflow: 'hidden',
    position: 'relative',
    height: 30,
    justifyContent: 'center',
  },
  pillFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '800',
    color: palette.ink,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    minHeight: 48,
  },
  tabLabel: { fontSize: 12, fontWeight: '800' },
  tabLabelActive: { color: palette.cherry },
  tabLabelIdle: { color: palette.inkLight },
  tabDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: palette.cherry,
  },
  tabDotIdle: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'transparent' },
});
