/**
 * MainTabs.tsx
 * Bottom tab navigator with 4 tabs.
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { MainTabParamList } from './NavigationTypes';
import { MetronomeScreen } from '@/ui/screens/MetronomeScreen';
import { TunerScreen } from '@/ui/screens/TunerScreen';
import { CoachStack } from './CoachStack';
import { ProfileScreen } from '@/ui/screens/ProfileScreen';
import { COLORS } from '@/ui/theme';

const Tab = createBottomTabNavigator<MainTabParamList>();

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { focused: IoniconsName; unfocused: IoniconsName }> = {
  Metronome: { focused: 'musical-notes', unfocused: 'musical-notes-outline' },
  Tuner: { focused: 'radio', unfocused: 'radio-outline' },
  Coach: { focused: 'fitness', unfocused: 'fitness-outline' },
  Profile: { focused: 'person', unfocused: 'person-outline' },
};

export function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarLabelStyle: { fontSize: 11, marginBottom: 2 },
        tabBarIcon: ({ focused, size }) => {
          const icons = TAB_ICONS[route.name as keyof MainTabParamList];
          const name = focused ? icons.focused : icons.unfocused;
          return (
            <Ionicons
              name={name}
              size={size}
              color={focused ? COLORS.accent : COLORS.textSecondary}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Metronome" component={MetronomeScreen} />
      <Tab.Screen name="Tuner" component={TunerScreen} />
      <Tab.Screen name="Coach" component={CoachStack} options={{ title: 'Coach' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
