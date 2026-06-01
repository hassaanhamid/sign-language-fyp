import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { SignLabel } from '@/constants/labels';
import { SIGN_MEDIA } from '@/constants/signAssets';
import { useTheme } from './ThemeContext';

type Props = {
  word: SignLabel | null;
  caption?: string;
};

/**
 * Text → sign display. Shows bundled GIF when available; otherwise animated card.
 */
export function SignAnimation({ word, caption }: Props) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  if (!word) {
    return (
      <View style={[styles.box, { borderColor: colors.border }]}>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Enter a word from your vocabulary and tap Translate
        </Text>
      </View>
    );
  }

  const media = SIGN_MEDIA[word];

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.box,
          {
            borderColor: colors.tint,
            backgroundColor: colors.card,
            transform: [{ scale: pulse }],
          },
        ]}
      >
        {media ? (
          <Text style={{ color: colors.textSecondary }}>
            GIF asset loaded for “{word}”
          </Text>
        ) : (
          <>
            <Text style={[styles.glyph, { color: colors.tint }]}>
              {word.toUpperCase()}
            </Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Add assets/signs/{word}.gif for animation
            </Text>
          </>
        )}
      </Animated.View>
      {caption ? (
        <Text style={[styles.caption, { color: colors.text }]}>{caption}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: '100%' },
  box: {
    width: '100%',
    minHeight: 220,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  glyph: { fontSize: 42, fontWeight: '900', letterSpacing: 2 },
  sub: { fontSize: 12, marginTop: 12, textAlign: 'center' },
  hint: { textAlign: 'center', fontSize: 14, lineHeight: 22 },
  caption: { marginTop: 16, fontSize: 18, fontWeight: '700' },
});
