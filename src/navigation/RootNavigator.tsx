/**
 * RootNavigator.tsx
 */

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { RootParamList } from './NavigationTypes';
import { MainTabs } from './MainTabs';

const Stack = createStackNavigator<RootParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
    </Stack.Navigator>
  );
}
