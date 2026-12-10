import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useAppTheme } from '@/context/theme-context';
import { Radius } from '@/theme/tokens';

type Props = {
  title: string;
  value: string;
  unit: string;
  icon: string;
  color: string;
  index?: number;
};

export function SensorCard({ title, value, unit, icon, color, index = 0 }: Props) {
  const { tokens } = useAppTheme();

  return (
    <Animated.View
      entering={FadeInUp.duration(600).delay(100 * index).springify().damping(18)}
      style={styles.wrapper}>
      <View style={[styles.card, { backgroundColor: tokens.bgSurface, borderColor: color + '33' }]}>
        <View style={[styles.iconDot, { backgroundColor: color + '20' }]}>
          <Text style={[styles.iconText, { color }]}>{icon}</Text>
        </View>
        <Text style={[styles.title, { color: tokens.textSecondary }]}>{title}</Text>
        <View style={styles.valueRow}>
          <Text style={[styles.value, { color: tokens.textPrimary, fontVariant: ['tabular-nums'] }]}>{value}</Text>
          <Text style={[styles.unit, { color: tokens.textMuted }]}>{unit}</Text>
        </View>
        <View style={[styles.accentLine, { backgroundColor: color }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '48%', marginBottom: 12 },
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 14,
    overflow: 'hidden',
  },
  iconDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  iconText: { fontSize: 18 },
  title: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { fontSize: 22, fontWeight: '700' },
  unit: { fontSize: 12, fontWeight: '500' },
  accentLine: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2 },
});
