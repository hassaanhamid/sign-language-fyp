/**
 * Root layout — drawer navigation, theme, and crash boundary.
 * Wraps all screens: Translator, Vocabulary, How to Use.
 */
import CustomDrawerContent from '@/components/CustomDrawerContent';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { ThemeProvider } from '@/components/ThemeContext';
import { useTheme } from '@/components/ThemeContext';
import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

function DrawerRoot() {
  const { colors } = useTheme();

  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { backgroundColor: colors.card, width: 280 },
        drawerType: 'front',
        drawerActiveTintColor: colors.tint,
        drawerInactiveTintColor: colors.textSecondary,
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Translator' }} />
      <Drawer.Screen name="vocabulary" options={{ title: 'Vocabulary' }} />
      <Drawer.Screen name="how-to-use" options={{ title: 'How to Use' }} />
    </Drawer>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppErrorBoundary>
        <ThemeProvider>
          <DrawerRoot />
        </ThemeProvider>
      </AppErrorBoundary>
    </GestureHandlerRootView>
  );
}
