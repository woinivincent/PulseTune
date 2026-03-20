import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { StyleSheet } from 'react-native';

import { RootNavigator } from '@/navigation/RootNavigator';
import { SubscriptionProvider } from '@/subscription/SubscriptionProvider';
import { COLORS } from '@/ui/theme';

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <NavigationContainer
          theme={{
            dark: true,
            colors: {
              primary: COLORS.accent,
              background: COLORS.bg,
              card: COLORS.surface,
              text: COLORS.textPrimary,
              border: COLORS.border,
              notification: COLORS.accent,
            },
          }}
        >
          <SubscriptionProvider>
            <StatusBar style="light" backgroundColor={COLORS.bg} />
            <RootNavigator />
          </SubscriptionProvider>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
