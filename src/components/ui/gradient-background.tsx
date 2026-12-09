// Solid-canvas wrapper — replaces the old LinearGradient GradientBackground.
import { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { useAppTheme } from '@/context/theme-context';

type Props = PropsWithChildren<{ style?: ViewStyle }>;

export function GradientBackground({ children, style }: Props) {
  const { tokens } = useAppTheme();

  return (
    <View style={[styles.fill, { backgroundColor: tokens.bgCanvas }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
