import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import ReportModal from '../components/ReportModal';
import RulesModal from '../components/RulesModal';
import { CONTENT_MAX_WIDTH } from '../layout';
import { getEntries } from '../reporter';
import { RECOMMENDED_MIN_PLAYERS } from '../engine/game';
import type { Group } from '../engine/types';
import type { SavedGame } from '../save';
import { MIN_ROWS, removeRow, setupStatus } from '../setup';
import { APP_NAME, APP_TAGLINE, colors } from '../theme';

interface Entry { name: string; group: Group }
const GROUPS: { value: Group; label: string }[] = [
  { value: 'guys', label: 'Male' },
  { value: 'girls', label: 'Female' },
  { value: 'everyone', label: 'Everyone' },
];

const START_STEPS = [
  'Type a name for each player, in seating order. You need at least 2 (6 or more is best). Tap Remove to delete a player.',
  'Pick Male, Female or Everyone for each player. Jack makes Male players drink, Queen makes Female players drink, and Everyone drinks on both.',
  'Tap Start game at the bottom, then pass the phone and draw a card on your turn.',
];

export default function SetupScreen({
  initialPlayers,
  saved,
  onStart,
  onResume,
  onDiscard,
}: {
  initialPlayers: Entry[];
  saved: SavedGame | null;
  onStart: (entries: Entry[]) => void;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const [entries, setEntries] = useState<Entry[]>(() => {
    const base = initialPlayers.slice();
    while (base.length < RECOMMENDED_MIN_PLAYERS) base.push({ name: '', group: 'everyone' });
    return base;
  });
  const update = (i: number, patch: Partial<Entry>) =>
    setEntries((e) => e.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const canRemove = entries.length > MIN_ROWS;
  const filled = entries.filter((e) => e.name.trim().length > 0);
  const { canStart, message } = setupStatus(entries.map((e) => e.name));

  const [rulesOpen, setRulesOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [errorCount, setErrorCount] = useState(0);
  useEffect(() => {
    getEntries().then((e) => setErrorCount(e.length)).catch(() => {});
  }, [reportOpen]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>{APP_NAME}</Text>
      <Text style={s.tag}>{APP_TAGLINE}</Text>
      {saved && (
        <View style={s.resume}>
          <Text style={s.resumeTitle}>Game in progress</Text>
          <Text style={s.resumeSub}>
            {saved.state.players.length} players · {saved.state.deck.length} cards left
            {saved.state.over ? ' · finished' : ''}
          </Text>
          <Pressable style={s.resumeBtn} onPress={onResume}>
            <Text style={s.startText}>{saved.state.over ? 'View last card' : 'Resume game'}</Text>
          </Pressable>
          <Pressable onPress={onDiscard}><Text style={s.discard}>Discard saved game</Text></Pressable>
        </View>
      )}
      <Pressable onPress={() => setRulesOpen(true)} style={s.rulesLink}>
        <Text style={s.rulesLinkText}>How to play</Text>
      </Pressable>
      <RulesModal visible={rulesOpen} onClose={() => setRulesOpen(false)} />
      <View style={s.banner} accessibilityRole="summary" accessibilityLabel="How to start the game">
        <Text style={s.bannerTitle}>How to start</Text>
        {START_STEPS.map((t, i) => (
          <View key={i} style={s.stepRow}>
            <Text style={s.stepNum}>{i + 1}</Text>
            <Text style={s.stepText}>{t}</Text>
          </View>
        ))}
      </View>
      {entries.map((e, i) => (
        <View key={i} style={s.row}>
          <View style={s.nameRow}>
            <TextInput
              style={s.input}
              placeholder={`Player ${i + 1}`}
              placeholderTextColor={colors.muted}
              value={e.name}
              onChangeText={(t) => update(i, { name: t })}
              maxLength={16}
            />
            <Pressable
              onPress={() => setEntries((list) => removeRow(list, i))}
              disabled={!canRemove}
              hitSlop={8}
              accessibilityLabel={`Remove player ${i + 1}`}
              style={[s.remove, !canRemove && { opacity: 0.3 }]}
            >
              <Text style={s.removeText}>Remove</Text>
            </Pressable>
          </View>
          <View style={s.groups}>
            {GROUPS.map((g) => (
              <Pressable
                key={g.value}
                onPress={() => update(i, { group: g.value })}
                style={[s.chip, e.group === g.value && s.chipOn]}
              >
                <Text style={[s.chipText, e.group === g.value && s.chipTextOn]}>{g.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <Pressable style={s.add} onPress={() => setEntries((e) => [...e, { name: '', group: 'everyone' }])}>
        <Text style={s.addText}>+ Add player</Text>
      </Pressable>
      <Pressable onPress={() => setReportOpen(true)} style={s.reportLink}>
        <Text style={s.reportLinkText}>
          Report a problem{errorCount > 0 ? ` (${errorCount} logged)` : ''}
        </Text>
      </Pressable>
      <ReportModal visible={reportOpen} onClose={() => setReportOpen(false)} />
      <Text style={s.legal}>18+ only. Drink responsibly. Never drink and drive.</Text>
    </ScrollView>
    <View style={s.footer}>
      <View style={s.footerInner}>
        <Text style={[s.status, canStart && s.statusOk]}>{message}</Text>
        <Pressable
          style={[s.start, !canStart && { opacity: 0.4 }]}
          disabled={!canStart}
          onPress={() => onStart(filled)}
          accessibilityLabel={saved ? 'Start new game' : 'Start game'}
        >
          <Text style={s.startText}>{saved ? 'Start new game' : 'Start game'}</Text>
        </Pressable>
      </View>
    </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 60, gap: 12, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  title: { color: colors.accent, fontSize: 56, fontWeight: '900', textAlign: 'center', letterSpacing: 4 },
  tag: { color: colors.accent2, textAlign: 'center', fontSize: 13, marginBottom: 8 },
  banner: { backgroundColor: colors.panel, borderRadius: 14, borderLeftWidth: 4, borderLeftColor: colors.accent, padding: 14, gap: 8, marginBottom: 8 },
  bannerTitle: { color: colors.accent, fontSize: 16, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepNum: { color: colors.onAccent, backgroundColor: colors.accent, width: 22, height: 22, borderRadius: 11, textAlign: 'center', lineHeight: 22, fontSize: 13, fontWeight: '900', overflow: 'hidden' },
  stepText: { color: colors.text, fontSize: 14, lineHeight: 20, flex: 1 },
  row: { backgroundColor: colors.panel, borderRadius: 12, padding: 10, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, color: colors.text, fontSize: 18, paddingVertical: 6 },
  remove: { flexShrink: 0, borderWidth: 1.5, borderColor: colors.red, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 },
  removeText: { color: '#ff6b6b', fontWeight: '800', fontSize: 14 },
  groups: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.muted },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted },
  chipTextOn: { color: colors.onAccent, fontWeight: '700' },
  add: { padding: 12, alignItems: 'center' },
  addText: { color: colors.accent2, fontSize: 16 },
  footer: { backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.panel, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  footerInner: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', gap: 10 },
  status: { color: colors.accent2, textAlign: 'center', fontSize: 14 },
  statusOk: { color: colors.muted },
  start: { backgroundColor: colors.accent, borderRadius: 14, padding: 18, alignItems: 'center' },
  startText: { color: colors.onAccent, fontSize: 20, fontWeight: '800' },
  resume: { backgroundColor: colors.panel, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.accent },
  resumeTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  resumeSub: { color: colors.muted },
  resumeBtn: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' },
  discard: { color: colors.muted, textAlign: 'center', textDecorationLine: 'underline', paddingTop: 4 },
  rulesLink: { alignSelf: 'center', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.accent2 },
  rulesLinkText: { color: colors.accent2, fontSize: 14, fontWeight: '600' },
  reportLink: { alignSelf: 'center', paddingVertical: 8 },
  reportLinkText: { color: colors.muted, fontSize: 14, textDecorationLine: 'underline' },
  legal: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 12 },
});
