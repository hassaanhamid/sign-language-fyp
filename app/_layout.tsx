import '@/lib/setupTfjs';
import CustomDrawerContent from '@/components/CustomDrawerContent';
import { ThemeProvider } from '@/components/ThemeContext';
import { Drawer } from 'expo-router/drawer';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <Drawer
          drawerContent={() => <CustomDrawerContent />}
          screenOptions={{
            headerShown: false,
            drawerStyle: { backgroundColor: '#1B2838', width: 280 },
            drawerType: 'front',
          }}
        >
          <Drawer.Screen name="index" options={{ title: 'Translator' }} />
        </Drawer>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
