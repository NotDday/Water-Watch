import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { Space, type ThemeTokens } from '@/theme/tokens';

export const LIFECYCLE_STEPS = [
  'Submitted',
  'Under Investigation',
  'Action Taken',
  'Resolved',
] as const;

export type LifecycleStatus = (typeof LIFECYCLE_STEPS)[number];

const STEP_ICONS: Record<LifecycleStatus, keyof typeof Ionicons.glyphMap> = {
  Submitted: 'paper-plane-outline',
  'Under Investigation': 'search-outline',
  'Action Taken': 'build-outline',
  Resolved: 'checkmark-circle-outline',
};

type Props = {
  currentStatus: LifecycleStatus;
  compact?: boolean;
};

export function LifecycleStepper({ currentStatus, compact = false }: Props) {
  const { tokens } = useAppTheme();
  const activeIndex = Math.max(0, LIFECYCLE_STEPS.indexOf(currentStatus));

  return (
    <View style={styles.wrap} accessibilityLabel={`Grievance status: ${currentStatus}`}>
      {LIFECYCLE_STEPS.map((step, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;

        const nodeColor = done || active ? stepColor(tokens, step) : tokens.borderDefault;
        const trackDone = i < activeIndex;

        return (
          <View key={step} style={styles.stepCol}>
            <View style={styles.nodeRow}>
              {i > 0 && (
                <View
                  style={[
                    styles.track,
                    { backgroundColor: trackDone ? stepColor(tokens, LIFECYCLE_STEPS[i - 1]) : tokens.borderDefault },
                  ]}
                />
              )}
              <View
                style={[
                  styles.node,
                  { borderColor: nodeColor },
                  (done || active) && { backgroundColor: nodeColor },
                ]}
                accessibilityElementsHidden
              >
                {(done || active) && (
                  <Ionicons name={active ? STEP_ICONS[step] : 'checkmark'} size={12} color="#FFFFFF" />
                )}
              </View>
              {i < LIFECYCLE_STEPS.length - 1 && (
                <View
                  style={[
                    styles.track,
                    { backgroundColor: i < activeIndex ? nodeColor : tokens.borderDefault },
                  ]}
                />
              )}
            </View>
            {!compact && (
              <Text
                style={[
                  styles.stepLabel,
                  { color: active ? nodeColor : done ? tokens.textSecondary : tokens.textMuted },
                ]}
                numberOfLines={compact ? 1 : 2}
              >
                {step}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

function stepColor(tokens: ThemeTokens, step: LifecycleStatus): string {
  switch (step) {
    case 'Submitted':
      return tokens.statusSubmitted;
    case 'Under Investigation':
      return tokens.statusInvestigating;
    case 'Action Taken':
      return tokens.statusActionTaken;
    case 'Resolved':
      return tokens.statusResolved;
  }
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'flex-start' },
  stepCol: { flex: 1, alignItems: 'center' },
  nodeRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  node: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { flex: 1, height: 2, borderRadius: 1 },
  stepLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: Space.xs,
    paddingHorizontal: 2,
  },
});
