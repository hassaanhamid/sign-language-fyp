/**
 * Catches React render errors so the app shows a message instead of a white screen.
 * Wraps the drawer in app/_layout.tsx.
 */
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type Props = {
  children: React.ReactNode;
};

type State = {
  error: Error | null;
};

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('SignSpeak crashed:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.wrap}>
          <Text style={styles.title}>SignSpeak could not start</Text>
          <ScrollView style={styles.scroll}>
            <Text style={styles.message}>{this.state.error.message}</Text>
          </ScrollView>
          <Text style={styles.hint}>
            Reinstall the APK after running setup.ps1 and build:apk. If this persists, share this
            message with your developer.
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    paddingTop: 64,
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: '#1565C0', marginBottom: 16 },
  scroll: { maxHeight: 240, marginBottom: 16 },
  message: { fontSize: 14, color: '#333', lineHeight: 22 },
  hint: { fontSize: 12, color: '#666', lineHeight: 18 },
});
