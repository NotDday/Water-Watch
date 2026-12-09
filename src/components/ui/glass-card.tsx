// Solid-surface card — replaces the old glass/translucent GlassCard.
import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { Radius } from '@/theme/tokens';

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  highlight?: boolean;
}>;

export function GlassCard({ children, style, highlight }: Props) {
  const { tokens } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: highlight ? tokens.borderStrong : tokens.borderDefault,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
});
