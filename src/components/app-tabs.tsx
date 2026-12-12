import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';

import { useAppTheme } from '@/context/theme-context';

type TabIcon = keyof typeof Ionicons.glyphMap;

interface TabConfig {
  name: string;
  label: string;
  icon: TabIcon;
  iconFocused: TabIcon;
}

const TABS: TabConfig[] = [
  { name: 'index', label: 'Home', icon: 'water-outline', iconFocused: 'water' },
  { name: 'monitoring', label: 'Monitoring', icon: 'pulse-outline', iconFocused: 'pulse' },
  { name: 'prediction', label: 'Prediction', icon: 'analytics-outline', iconFocused: 'analytics' },
  { name: 'complaints', label: 'Grievances', icon: 'flag-outline', iconFocused: 'flag' },
  { name: 'profile', label: 'Profile', icon: 'person-outline', iconFocused: 'person' },
];

export default function AppTabs() {
  const { tokens } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.brandPrimary,
        tabBarInactiveTintColor: tokens.textMuted,
        tabBarStyle: {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderDefault,
          borderTopWidth: StyleSheet.hairlineWidth,
          paddingBottom: 0,
          height: Platform.select({ ios: 84, default: 60 }),
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          lineHeight: 16,
        },
        tabBarIconStyle: { marginTop: 4 },
        tabBarItemStyle: { minHeight: 44, paddingVertical: 6 },
        sceneStyle: { backgroundColor: tokens.bgCanvas },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons
                name={focused ? tab.iconFocused : tab.icon}
                size={size ?? 22}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
