/**
 * Home screen — SignSpeak translator.
 * Two modes: Sign→Text (camera) and Text→Sign (type a sentence, play GIFs).
 * Camera uses SignCamera; text mode uses parseSentence + SignAnimation.
 */
import { AppHeader } from '@/components/AppHeader';
import { SignAnimation } from '@/components/SignAnimation';
import { SignCamera } from '@/components/SignCamera';
import { useTheme } from '@/components/ThemeContext';
import { SIGN_LABELS } from '@/constants/labels';
import { lookupSignWord, parseSentence } from '@/constants/signAssets';
import { Ionicons } from '@expo/vector-icons';
import { useCameraPermissions } from 'expo-camera';
import React, { useEffect, useState } from 'react';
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
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('sign');
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [inputText, setInputText] = useState('');
  const [signWords, setSignWords] = useState<ReturnType<typeof parseSentence>>([]);
  const [unknownWords, setUnknownWords] = useState<string[]>([]);
  const [lastTranslation, setLastTranslation] = useState('');
  const [recordNonce, setRecordNonce] = useState(0);

  useEffect(() => {
    if (mode === 'sign' && permission && !permission.granted) {
      requestPermission();
    }
  }, [mode, permission, requestPermission]);

  const switchMode = (next: Mode) => {
    setRecordNonce(0);
    setMode(next);
  };

  const onTranslateText = () => {
    const words = parseSentence(inputText);
    const allTokens = inputText.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const unknown = allTokens.filter((t) => !lookupSignWord(t));
    setUnknownWords(unknown);
    if (words.length > 0) {
      setSignWords(words);
      setLastTranslation(words.join(' → '));
    } else {
      setSignWords([]);
      setLastTranslation('');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <AppHeader title="Translator" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.toggleRow}>
          <Toggle
            label="Sign → Text"
            active={mode === 'sign'}
            onPress={() => switchMode('sign')}
            colors={colors}
          />
          <Toggle
            label="Text → Sign"
            active={mode === 'text'}
            onPress={() => switchMode('text')}
            colors={colors}
          />
        </View>

        <View style={[styles.preview, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {mode === 'sign' ? (
            <>
              <SignCamera
                facing={facing}
                recordNonce={recordNonce}
                onTranslation={(word, conf) =>
                  setLastTranslation(
                    conf >= 0.35 ? word : `${word}? (${Math.round(conf * 100)}%)`,
                  )
                }
              />
              <TouchableOpacity
                style={styles.flip}
                onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="camera-reverse" size={22} color="#fff" />
              </TouchableOpacity>
            </>
          ) : (
            <SignAnimation words={signWords} caption={lastTranslation || undefined} />
          )}
        </View>

        <ScrollView
          style={styles.bottom}
          contentContainerStyle={styles.bottomContent}
          keyboardShouldPersistTaps="handled"
        >
          {mode === 'text' ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>ENGLISH TEXT</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                placeholder={`e.g. ${SIGN_LABELS.slice(0, 3).join(' ')}`}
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
                  Not in vocabulary: {unknownWords.join(', ')}
                </Text>
              ) : null}
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                See Vocabulary in the menu for all {SIGN_LABELS.length} supported words.
              </Text>
            </View>
          ) : (
            <View style={[styles.resultCard, { borderColor: colors.tint, backgroundColor: colors.card }]}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.tint }]}
                onPress={() => setRecordNonce((n) => n + 1)}
              >
                <Ionicons name="videocam" size={20} color="#fff" />
                <Text style={styles.btnText}>Record Sign</Text>
              </TouchableOpacity>
              <Text style={[styles.scanHelp, { color: colors.textSecondary }]}>
                Tap Record Sign when ready. Perform the full sign during the countdown and keep one
                hand inside the box with plain background and good lighting.
              </Text>
              <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>TRANSLATION</Text>
              <Text style={[styles.resultText, { color: colors.tint }]}>
                {lastTranslation || 'Waiting for sign…'}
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
          borderColor: active ? colors.tint : colors.border,
        },
      ]}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700', fontSize: 14 }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  toggleRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginTop: 8, marginBottom: 8 },
  toggle: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  preview: {
    height: 340,
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
  },
  flip: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 10,
    borderRadius: 24,
    zIndex: 2,
  },
  bottom: { flex: 1 },
  bottomContent: { padding: 16, paddingBottom: 24 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  input: {
    fontSize: 16,
    minHeight: 88,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  warn: { marginTop: 10, fontSize: 13 },
  hint: { marginTop: 12, fontSize: 12, lineHeight: 18 },
  resultCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    marginBottom: 8,
    width: '100%',
  },
  scanHelp: { fontSize: 12, textAlign: 'center', marginBottom: 16, lineHeight: 18 },
  resultLabel: { fontSize: 11, letterSpacing: 2, fontWeight: '700' },
  resultText: { fontSize: 28, fontWeight: '900', marginTop: 8, textAlign: 'center' },
});
