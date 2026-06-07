import type { SignLabel } from '@/constants/labels';
import { SIGN_MEDIA } from '@/constants/signAssets';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from './ThemeContext';

const WORD_MS = 3500;

type Props = {
  words: SignLabel[];
  caption?: string;
};

export function SignAnimation({ words, caption }: Props) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setIndex(0);
    setPlaying(words.length > 1);
  }, [words]);

  useEffect(() => {
    if (!playing || words.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % words.length);
    }, WORD_MS);
    return () => clearInterval(id);
  }, [playing, words]);

  if (words.length === 0) {
    return (
      <View style={[styles.box, { borderColor: colors.border }]}>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Type a sentence (e.g. book drink go) and tap Translate
        </Text>
      </View>
    );
  }

  const word = words[index];
  const media = SIGN_MEDIA[word];
  const mediaKey = useRef(`${word}-${index}`);

  useEffect(() => {
    mediaKey.current = `${word}-${index}-${Date.now()}`;
  }, [word, index]);

  return (
    <View style={styles.wrap}>
      <View style={[styles.box, { borderColor: colors.tint, backgroundColor: colors.card }]}>
        {media ? (
          <Image
            key={mediaKey.current}
            source={media}
            style={styles.media}
            contentFit="contain"
            autoplay
          />
        ) : (
          <Text style={{ color: colors.textSecondary }}>Missing clip for {word}</Text>
        )}
        <Text style={styles.wordBadge}>{word}</Text>
      </View>

      {words.length > 1 ? (
        <View style={styles.controls}>
          <TouchableOpacity
            onPress={() => {
              setPlaying(false);
              setIndex((i) => (i - 1 + words.length) % words.length);
            }}
          >
            <Ionicons name="play-back" size={24} color={colors.tint} />
          </TouchableOpacity>
          <Text style={[styles.step, { color: colors.text }]}>
            {index + 1} / {words.length}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setPlaying(false);
              setIndex((i) => (i + 1) % words.length);
            }}
          >
            <Ionicons name="play-forward" size={24} color={colors.tint} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setPlaying((p) => !p)}>
            <Ionicons name={playing ? 'pause' : 'play'} size={24} color={colors.tint} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.wordRow}>
        {words.map((w, i) => (
          <TouchableOpacity
            key={`${w}-${i}`}
            onPress={() => {
              setPlaying(false);
              setIndex(i);
            }}
            style={[
              styles.chip,
              {
                backgroundColor: i === index ? colors.tint : colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={{ color: i === index ? '#fff' : colors.text, fontWeight: '700' }}>
              {w}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {caption ? (
        <Text style={[styles.caption, { color: colors.text }]}>{caption}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: '100%', paddingHorizontal: 4 },
  box: {
    width: '100%',
    height: 280,
    borderRadius: 16,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  media: { width: '100%', height: '88%' },
  wordBadge: {
    position: 'absolute',
    bottom: 8,
    fontSize: 16,
    fontWeight: '800',
    backgroundColor: 'rgba(0,0,0,0.45)',
    color: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  hint: { textAlign: 'center', fontSize: 14, padding: 16 },
  caption: { marginTop: 10, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 },
  step: { fontSize: 14, fontWeight: '700' },
  wordRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
});
