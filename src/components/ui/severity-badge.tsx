import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { Radius, Space, type SeverityLevel, type ThemeTokens } from '@/theme/tokens';

type Props = {
  level: SeverityLevel;
  label: string;
  subtitle?: string;
};

export function SeverityBadge({ level, label, subtitle }: Props) {
  const { tokens } = useAppTheme();
  const sev = tokens.severity[level];

  return (
    <View style={[styles.badge, { backgroundColor: sev.bg, borderColor: sev.fg + '55' }]}>
      <Ionicons name={sev.icon as keyof typeof Ionicons.glyphMap} size={14} color={sev.fg} />
      <View style={styles.textBlock}>
        <Text style={[styles.label, { color: sev.fg }]}>{label}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: sev.fg + 'CC' }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function severityFor(tokens: ThemeTokens, level: SeverityLevel) {
  return tokens.severity[level];
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Space.md,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  textBlock: { flexShrink: 1 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  subtitle: { fontSize: 12, lineHeight: 16, fontWeight: '500', marginTop: 1 },
});
