import { StyleSheet, Text, View } from 'react-native';

import { BorderRadius } from '@/constants/theme';
import { useAppTheme } from '@/context/theme-context';

type Props = {
  label: string;
  color: string;
};

export function StatusPill({ label, color }: Props) {
  const { tokens } = useAppTheme();

  return (
    <View style={[styles.wrapper, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderDefault }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    gap: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: '600' },
});
