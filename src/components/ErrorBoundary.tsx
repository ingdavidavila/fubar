import { Component, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { logError } from '../reporter';
import { colors } from '../theme';
import ReportModal from './ReportModal';

interface State { failed: boolean; reportOpen: boolean }

/** Catches errors thrown while rendering, logs them, and shows a recovery screen instead of a blank crash. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false, reportOpen: false };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: { componentStack?: string | null }) {
    logError('render', error instanceof Error && info?.componentStack
      ? Object.assign(new Error(error.message), { stack: `${error.stack ?? ''}\nComponent stack:${info.componentStack}` })
      : error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={s.root}>
        <Text style={s.title}>Something went wrong</Text>
        <Text style={s.body}>
          Sorry about that. Your game is saved. Try again, and if it keeps happening, send a report so it can be fixed.
        </Text>
        <Pressable style={s.primary} onPress={() => this.setState({ failed: false })}>
          <Text style={s.primaryText}>Try again</Text>
        </Pressable>
        <Pressable style={s.secondary} onPress={() => this.setState({ reportOpen: true })}>
          <Text style={s.secondaryText}>Report a problem</Text>
        </Pressable>
        <ReportModal visible={this.state.reportOpen} onClose={() => this.setState({ reportOpen: false })} />
      </View>
    );
  }
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 16 },
  title: { color: colors.accent, fontSize: 30, fontWeight: '900', textAlign: 'center' },
  body: { color: colors.text, fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 520 },
  primary: { backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 36, alignSelf: 'stretch', alignItems: 'center', maxWidth: 420, width: '100%' },
  primaryText: { color: colors.onAccent, fontSize: 18, fontWeight: '800' },
  secondary: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 36, borderWidth: 1, borderColor: colors.accent2, alignSelf: 'stretch', alignItems: 'center', maxWidth: 420, width: '100%' },
  secondaryText: { color: colors.accent2, fontSize: 16, fontWeight: '700' },
});
