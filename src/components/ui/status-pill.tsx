import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { Radius, Space } from '@/theme/tokens';

type Props = {
  label: string;
  color: string;
};

export function StatusPill({ label, color }: Props) {
  const { tokens } = useAppTheme();

  return (
    <View style={[styles.wrapper, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderDefault }]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.full,
    paddingHorizontal: Space.md,
    paddingVertical: 6,
    borderWidth: 1,
  },
  label: { fontSize: 13, fontWeight: '600' },
});
