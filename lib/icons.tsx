import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';

import { palette } from './theme';

/**
 * ChoreChart icon system — flat MaterialCommunityIcons, one per chore
 * and one per tab. No stock photos, no photo hero: every chore is a
 * flat icon on a tinted disc, in the app's own visual language.
 */

export const CHORE_ICONS: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  dishes: 'silverware-fork-knife',
  'vacuum-living-room': 'robot-vacuum',
  'clean-bathroom': 'shower',
  laundry: 'washing-machine',
  'take-out-bins': 'trash-can-outline',
  'cook-dinner': 'chef-hat',
  'wipe-kitchen': 'spray-bottle',
  'water-plants': 'watering-can',
};

export function choreIconName(choreId: string): keyof typeof MaterialCommunityIcons.glyphMap {
  return CHORE_ICONS[choreId] ?? 'broom';
}

/** A chore icon on a tinted disc — the app's standard chore mark. */
export function ChoreIcon({
  choreId,
  size = 26,
  color = palette.cherry,
  background = palette.cherrySoft,
  disc = 56,
}: {
  choreId: string;
  size?: number;
  color?: string;
  background?: string;
  disc?: number;
}) {
  return (
    <View
      style={{
        width: disc,
        height: disc,
        borderRadius: disc / 2,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialCommunityIcons name={choreIconName(choreId)} size={size} color={color} />
    </View>
  );
}

/** The pinwheel — the app's refresh motif, drawn as four blades. */
export function PinwheelMark({ size = 30, color = palette.cherry }: { size?: number; color?: string }) {
  const blade = size * 0.42;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: blade, height: blade, borderRadius: blade, backgroundColor: color, transform: [{ translateX: -blade / 2 }, { translateY: -blade / 2 }] }} />
      <View style={{ position: 'absolute', width: blade, height: blade, borderRadius: blade, backgroundColor: palette.sage, transform: [{ translateX: blade / 2 }, { translateY: -blade / 2 }] }} />
      <View style={{ position: 'absolute', width: blade, height: blade, borderRadius: blade, backgroundColor: color, opacity: 0.65, transform: [{ translateX: blade / 2 }, { translateY: blade / 2 }] }} />
      <View style={{ position: 'absolute', width: blade, height: blade, borderRadius: blade, backgroundColor: palette.sage, opacity: 0.65, transform: [{ translateX: -blade / 2 }, { translateY: blade / 2 }] }} />
      <View style={{ width: size * 0.2, height: size * 0.2, borderRadius: size * 0.1, backgroundColor: palette.ink }} />
    </View>
  );
}
