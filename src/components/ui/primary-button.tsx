import { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable as RNPressable, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useAppTheme } from '@/context/theme-context';
import { hapticImpact } from '@/lib/haptics';
import { Radius } from '@/theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = PropsWithChildren<{
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  label?: string; // used when children omitted
  accessibilityLabel?: string;
}>;

export function PrimaryButton({
  children,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  label,
  accessibilityLabel,
}: Props) {
  const { tokens, scheme } = useAppTheme();
  const pressed = useSharedValue(0);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(pressed.value ? 0.97 : 1, { damping: 18, stiffness: 320 }) }],
  }));

  const variantStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: tokens.brandPrimary, borderWidth: 0 }
      : variant === 'secondary'
        ? { backgroundColor: tokens.bgSurface, borderWidth: 1, borderColor: tokens.borderStrong }
        : variant === 'danger'
          ? { backgroundColor: tokens.danger, borderWidth: 0 }
          : { backgroundColor: 'transparent', borderWidth: 1, borderColor: tokens.borderDefault };

  const textColor: string =
    variant === 'primary'
      ? '#FFFFFF'
      : variant === 'danger'
        ? '#FFFFFF'
        : variant === 'secondary'
          ? tokens.textPrimary
          : tokens.textSecondary;

  return (
    <AnimatedPressable
      onPressIn={() => (pressed.value = 1)}
      onPressOut={() => (pressed.value = 0)}
      onPress={() => {
        if (disabled || loading) return;
        hapticImpact();
        onPress?.();
      }}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      style={animated}
    >
      <Animated.View
        style={[
          styles.button,
          variantStyle,
          (disabled || loading) && styles.dimmed,
          variant === 'primary' && scheme === 'light' && styles.primaryShadow,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <Text style={[styles.label, { color: textColor }]}>{children ?? label}</Text>
        )}
      </Animated.View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'center' },
  dimmed: { opacity: 0.5 },
  primaryShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
});
