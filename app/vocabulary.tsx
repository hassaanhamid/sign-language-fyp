/**
 * Vocabulary screen — lists the 15 glosses the model was trained on.
 * Must stay in sync with constants/labels.ts and the TFLite classifier.
 */
import { AppHeader } from '@/components/AppHeader';
import { useTheme } from '@/components/ThemeContext';
import { SIGN_LABELS } from '@/constants/labels';
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function VocabularyScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <AppHeader title="Vocabulary" showThemeToggle={false} />
      <View style={styles.hero}>
        <Text style={[styles.heroTitle, { color: colors.text }]}>{SIGN_LABELS.length} trained glosses</Text>
        <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
          Sign-to-Text and Text-to-Sign only recognize these WLASL words.
        </Text>
      </View>
      <FlatList
        data={[...SIGN_LABELS]}
        keyExtractor={(item, i) => `${item}-${i}`}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => (
          <View style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.index, { color: colors.tint }]}>{index}</Text>
            <Text style={[styles.word, { color: colors.text }]}>{item}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  hero: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  heroTitle: { fontSize: 22, fontWeight: '800' },
  heroSub: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  list: { padding: 16, paddingBottom: 32 },
  row: { gap: 10, marginBottom: 10 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  index: { fontSize: 12, fontWeight: '800', width: 22 },
  word: { fontSize: 15, fontWeight: '700', flex: 1 },
});
