// app/(app)/_layout.tsx
import { Tabs } from 'expo-router';
import { useColorScheme, View, StyleSheet } from 'react-native';
import { Colors } from '@/src/constants/brand';
import {
  //   Chrome as HomeIcon,
  Home as HomeIcon,
  Clock,
  CalendarOff,
  User,
} from 'lucide-react-native';

// Install lucide: npm install lucide-react-native
// Or use a simpler approach with text/emoji icons if you want to skip the install

function TabIcon({
  icon: Icon,
  color,
  size,
}: {
  icon: React.ElementType;
  // color can be a React Native ColorValue (string | number | OpaqueColorValue)
  color: any;
  size: number;
}) {
  // lucide-react-native expects a string color, coerce ColorValue to string
  return <Icon size={size} color={String(color)} strokeWidth={2} />;
}

export default function AppLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Punch',
          tabBarIcon: ({ color, size }) => <TabIcon icon={HomeIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color, size }) => <TabIcon icon={Clock} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="leaves"
        options={{
          title: 'Leaves',
          tabBarIcon: ({ color, size }) => <TabIcon icon={CalendarOff} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <TabIcon icon={User} color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
