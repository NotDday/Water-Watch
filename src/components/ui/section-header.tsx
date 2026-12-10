import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/context/theme-context';
import { Space, Type } from '@/theme/tokens';

type Props = {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
};

export function SectionHeader({ title, subtitle, action }: Props) {
  const { tokens } = useAppTheme();

  return (
    <View style={styles.container}>
      <View>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>{title}</Text>
        {subtitle && <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>{subtitle}</Text>}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Space.base,
    marginTop: Space.sm,
  },
  title: {
    ...Type.sectionTitle,
  },
  subtitle: {
    ...Type.caption,
    marginTop: 2,
  },
});
