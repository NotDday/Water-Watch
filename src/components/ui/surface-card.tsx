import { PropsWithChildren } from 'react';
import { Pressable as RNPressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppTheme } from '@/context/theme-context';
import { hapticImpact } from '@/lib/haptics';
import { Radius, Space } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

const PAD: Record<'sm' | 'md' | 'lg', number> = {
  sm: Space.md,
  md: Space.base,
  lg: Space.xl,
};

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  padding?: 'sm' | 'md' | 'lg';
  onPress?: () => void;
  accessibilityLabel?: string;
}>;

export function SurfaceCard({ children, style, padding = 'md', onPress, accessibilityLabel }: Props) {
  const { tokens } = useAppTheme();
  const pressed = useSharedValue(0);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(pressed.value ? 0.97 : 1, { damping: 18, stiffness: 320 }) }],
  }));

  const card = (
    <View
      style={[
        styles.card,
        { backgroundColor: tokens.bgSurface, borderColor: tokens.borderDefault, padding: PAD[padding] },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (!onPress) {
    return <Animated.View style={animated}>{card}</Animated.View>;
  }

  return (
    <AnimatedPressable
      onPressIn={() => (pressed.value = 1)}
      onPressOut={() => (pressed.value = 0)}
      onPress={() => {
        hapticImpact();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={animated}>{card}</Animated.View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
});
