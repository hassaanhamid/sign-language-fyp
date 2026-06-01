import { SignAnimation } from '@/components/SignAnimation';
import { SignCamera } from '@/components/SignCamera';
import { useTheme } from '@/components/ThemeContext';
import { SIGN_LABELS } from '@/constants/labels';
import { lookupSignWord, parseSentence } from '@/constants/signAssets';
import { Ionicons } from '@expo/vector-icons';
import { DrawerActions } from '@react-navigation/native';
import { useNavigation } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Mode = 'sign' | 'text';

export default function HomeScreen() {
  const navigation = useNavigation();
  const { colors, toggleTheme } = useTheme();
  const [mode, setMode] = useState<Mode>('sign');
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [inputText, setInputText] = useState('');
  const [signWord, setSignWord] = useState<ReturnType<typeof lookupSignWord>>(null);
  const [unknownWords, setUnknownWords] = useState<string[]>([]);
  const [lastTranslation, setLastTranslation] = useState('');

  const vocabHint = useMemo(() => SIGN_LABELS.join(', '), []);

  const onTranslateText = () => {
    const words = parseSentence(inputText);
    const allTokens = inputText.trim().toLowerCase().split(/\s+/);
    const unknown = allTokens.filter((t) => !lookupSignWord(t));
    setUnknownWords(unknown);
    if (words.length > 0) {
      setSignWord(words[0]);
      setLastTranslation(words.join(' → '));
    } else {
      setSignWord(null);
      setLastTranslation('');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          >
            <Ionicons name="menu" size={28} color={colors.icon} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            SignSpeak Translator
          </Text>
          <TouchableOpacity onPress={toggleTheme}>
            <Ionicons name="contrast" size={26} color={colors.icon} />
          </TouchableOpacity>
        </View>

        <View style={styles.toggleRow}>
          <Toggle
            label="Sign → Text"
            active={mode === 'sign'}
            onPress={() => setMode('sign')}
            colors={colors}
          />
          <Toggle
            label="Text → Sign"
            active={mode === 'text'}
            onPress={() => setMode('text')}
            colors={colors}
          />
        </View>

        <View style={[styles.preview, { backgroundColor: colors.card }]}>
          {mode === 'sign' ? (
            <>
              <SignCamera
                active={mode === 'sign'}
                facing={facing}
                onTranslation={(word, conf) =>
                  setLastTranslation(
                    conf >= 0.7 ? word : `${word}? (${Math.round(conf * 100)}%)`,
                  )
                }
              />
              <TouchableOpacity
                style={styles.flip}
                onPress={() =>
                  setFacing((f) => (f === 'front' ? 'back' : 'front'))
                }
              >
                <Ionicons name="camera-reverse" size={22} color="#fff" />
              </TouchableOpacity>
            </>
          ) : (
            <SignAnimation word={signWord} caption={lastTranslation || undefined} />
          )}
        </View>

        <ScrollView style={styles.bottom} keyboardShouldPersistTaps="handled">
          {mode === 'text' ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder={`Try: ${SIGN_LABELS.slice(0, 3).join(' ')}`}
                placeholderTextColor={colors.textSecondary}
                multiline
                value={inputText}
                onChangeText={setInputText}
              />
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.tint }]}
                onPress={onTranslateText}
              >
                <Ionicons name="language" size={18} color="#fff" />
                <Text style={styles.btnText}>Translate</Text>
              </TouchableOpacity>
              {unknownWords.length > 0 ? (
                <Text style={[styles.warn, { color: colors.danger }]}>
                  Unknown words (not in model): {unknownWords.join(', ')}
                </Text>
              ) : null}
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Vocabulary: {vocabHint}
              </Text>
            </View>
          ) : (
            <View style={[styles.resultCard, { borderColor: colors.tint, backgroundColor: colors.card }]}>
              <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
                TRANSLATION
              </Text>
              <Text style={[styles.resultText, { color: colors.tint }]}>
                {lastTranslation || 'Waiting for sign…'}
              </Text>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Trained signs: {vocabHint}
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Toggle({
  label,
  active,
  onPress,
  colors,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: (typeof import('@/components/ThemeContext').Colors)['dark'];
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.toggle,
        {
          backgroundColor: active ? colors.tint : colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700' }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  toggleRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 8 },
  toggle: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  preview: {
    height: 360,
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  flip: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 10,
    borderRadius: 24,
  },
  bottom: { flex: 1, padding: 16 },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    minHeight: 160,
  },
  input: { fontSize: 16, minHeight: 90, textAlignVertical: 'top' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 12,
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
  },
  btnText: { color: '#fff', fontWeight: '800' },
  warn: { marginTop: 10, fontSize: 13 },
  hint: { marginTop: 10, fontSize: 12, lineHeight: 18 },
  resultCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  resultLabel: { fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  resultText: { fontSize: 28, fontWeight: '900', marginTop: 8, textAlign: 'center' },
});
