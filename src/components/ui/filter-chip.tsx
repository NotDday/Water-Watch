import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { hapticSelection } from '@/lib/haptics';
import { Radius, Space } from '@/theme/tokens';

type Props = {
  label: string;
  active: boolean;
  onPress: () => void;
  count?: number;
  activeColor?: string;
};

export function FilterChip({ label, active, onPress, count, activeColor }: Props) {
  const { tokens } = useAppTheme();
  const accent = activeColor ?? tokens.brandPrimary;

  return (
    <Pressable
      onPress={() => {
        hapticSelection();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Filter: ${label}${count != null ? `, ${count} items` : ''}`}
      accessibilityState={{ selected: active }}
      hitSlop={{ top: 8, bottom: 8 }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? accent : tokens.bgSurface,
          borderColor: active ? accent : tokens.borderDefault,
        },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[styles.label, { color: active ? '#FFFFFF' : tokens.textSecondary }]} numberOfLines={1}>
        {label}
        {count != null && count > 0 ? ` ${count}` : ''}
      </Text>
      <View style={[styles.indicator, active && { backgroundColor: accent }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  indicator: {
    position: 'absolute',
    bottom: 6,
    left: Space.lg,
    right: Space.lg,
    height: 2,
    borderRadius: 1,
  },
});
