import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './ThemeContext';

export default function CustomDrawerContent() {
  const { colors } = useTheme();

  return (
    <DrawerContentScrollView
      contentContainerStyle={{ flex: 1, backgroundColor: colors.card }}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.tint }]}>SignSpeak</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Offline ASL Assistant
        </Text>
      </View>

      <DrawerRow icon="home" label="Translator" colors={colors} />
      <DrawerRow icon="information-circle" label="How it works" colors={colors} />
    </DrawerContentScrollView>
  );
}

function DrawerRow({
  icon,
  label,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  colors: (typeof import('./ThemeContext').Colors)['dark'];
}) {
  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={22} color={colors.tint} />
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 28,
    paddingTop: 56,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: { fontSize: 16, fontWeight: '600' },
});
