/** Top bar — menu button, title, optional dark/light toggle. Shared by all screens. */
import { useTheme } from '@/components/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { DrawerActions } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useNavigation } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  title?: string;
  showThemeToggle?: boolean;
};

export function AppHeader({ title = 'SignSpeak', showThemeToggle = true }: Props) {
  const navigation = useNavigation();
  const { colors, toggleTheme } = useTheme();

  return (
    <View style={[styles.header, { backgroundColor: colors.header, borderBottomColor: colors.border }]}>
      <TouchableOpacity
        onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons name="menu" size={26} color={colors.icon} />
      </TouchableOpacity>

      <View style={styles.brand}>
        <Image
          source={require('@/assets/images/signspeaklogo.jpg')}
          style={styles.logo}
          contentFit="contain"
        />
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      </View>

      {showThemeToggle ? (
        <TouchableOpacity onPress={toggleTheme} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Ionicons name="contrast" size={24} color={colors.icon} />
        </TouchableOpacity>
      ) : (
        <View style={{ width: 26 }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'center' },
  logo: { width: 36, height: 36 },
  title: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
});
