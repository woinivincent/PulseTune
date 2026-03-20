/**
 * CoachStack.tsx
 * Stack navigator for the Coach tab.
 */

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

import { CoachStackParamList } from './NavigationTypes';
import { CoachScreen } from '@/ui/screens/CoachScreen';
import { SessionHistoryScreen } from '@/ui/screens/SessionHistoryScreen';
import { COLORS } from '@/ui/theme';

const Stack = createStackNavigator<CoachStackParamList>();

export function CoachStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.textPrimary,
        headerTitleStyle: { fontSize: 16, fontWeight: '600' },
        headerBackTitleVisible: false,
        cardStyle: { backgroundColor: COLORS.bg },
      }}
    >
      <Stack.Screen name="CoachHome" component={CoachScreen} options={{ headerShown: false }} />
      <Stack.Screen name="SessionHistory" component={SessionHistoryScreen} options={{ title: 'Session History' }} />
    </Stack.Navigator>
  );
}
