/** Side drawer menu — links to Translator, Vocabulary, and How to Use. */
import { useTheme } from '@/components/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import {
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItem,
} from '@react-navigation/drawer';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={{ flex: 1, backgroundColor: colors.card }}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Image
          source={require('@/assets/images/signspeaklogo.jpg')}
          style={styles.logo}
          contentFit="contain"
        />
        <Text style={[styles.title, { color: colors.text }]}>SignSpeak</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Offline ASL Assistant
        </Text>
      </View>

      <DrawerItem
        label="Translator"
        icon={({ color, size }) => <Ionicons name="home" size={size} color={color} />}
        labelStyle={[styles.label, { color: colors.text }]}
        activeTintColor={colors.tint}
        inactiveTintColor={colors.textSecondary}
        onPress={() => router.push('/')}
      />
      <DrawerItem
        label="Vocabulary"
        icon={({ color, size }) => <Ionicons name="list" size={size} color={color} />}
        labelStyle={[styles.label, { color: colors.text }]}
        activeTintColor={colors.tint}
        inactiveTintColor={colors.textSecondary}
        onPress={() => router.push('/vocabulary')}
      />
      <DrawerItem
        label="How to Use"
        icon={({ color, size }) => <Ionicons name="help-circle" size={size} color={color} />}
        labelStyle={[styles.label, { color: colors.text }]}
        activeTintColor={colors.tint}
        inactiveTintColor={colors.textSecondary}
        onPress={() => router.push('/how-to-use')}
      />
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 24,
    paddingTop: 48,
    borderBottomWidth: 1,
    marginBottom: 8,
    alignItems: 'center',
  },
  logo: { width: 72, height: 72, marginBottom: 8 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4 },
  label: { fontSize: 16, fontWeight: '600', marginLeft: -8 },
});
