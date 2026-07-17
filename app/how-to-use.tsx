/**
 * How to Use — step-by-step guide for camera recording and text input.
 * Static content only; no ML logic here.
 */
import { AppHeader } from '@/components/AppHeader';
import { useTheme } from '@/components/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function Step({
  icon,
  title,
  body,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  colors: (typeof import('@/components/ThemeContext').Colors)['light'];
}) {
  return (
    <View style={[styles.step, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.tint + '22' }]}>
        <Ionicons name={icon} size={22} color={colors.tint} />
      </View>
      <View style={styles.stepBody}>
        <Text style={[styles.stepTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.stepText, { color: colors.textSecondary }]}>{body}</Text>
      </View>
    </View>
  );
}

export default function HowToUseScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <AppHeader title="How to Use" showThemeToggle={false} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.intro, { color: colors.textSecondary }]}>
          SignSpeak works fully offline after install. Use the side menu to open the translator,
          vocabulary list, and this guide.
        </Text>

        <Text style={[styles.section, { color: colors.tint }]}>Sign → Text</Text>
        <Step
          icon="videocam-outline"
          title="Camera"
          body="Tap Record Sign, wait for Get ready… then perform the FULL sign while it says Signing now…. Keep one hand inside the on-screen box. Use a plain background and even lighting."
          colors={colors}
        />

        <Text style={[styles.section, { color: colors.tint }]}>Text → Sign</Text>
        <Step
          icon="text-outline"
          title="Type supported words"
          body="Enter English words from the 15-gloss vocabulary and tap Translate. Reference GIF animations play offline."
          colors={colors}
        />

        <Text style={[styles.section, { color: colors.tint }]}>Tips</Text>
        <Step
          icon="sunny-outline"
          title="Lighting & background"
          body="Plain backgrounds, good lighting, and a steady signing pace improve recognition accuracy."
          colors={colors}
        />
        <Step
          icon="shield-checkmark-outline"
          title="Privacy"
          body="Recognition runs on your phone. Camera video is not sent to any server."
          colors={colors}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  intro: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  section: { fontSize: 13, fontWeight: '800', letterSpacing: 1, marginBottom: 10, marginTop: 8 },
  step: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBody: { flex: 1 },
  stepTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  stepText: { fontSize: 14, lineHeight: 20 },
});
