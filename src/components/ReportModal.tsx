import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../layout';
import { buildReport, clearEntries, shareReport } from '../reporter';
import { colors } from '../theme';

/** Shows the problem report and lets the user send it wherever they choose. */
export default function ReportModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [text, setText] = useState('Loading…');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    setNote('');
    buildReport().then(setText).catch(() => setText('Could not build the report.'));
  }, [visible]);

  const send = async () => {
    const outcome = await shareReport(text);
    setNote(
      outcome === 'unsupported'
        ? 'Sharing is not available here. Press and hold the text below to copy it.'
        : outcome === 'shared' ? 'Thanks. The report went where you sent it.' : '',
    );
  };

  const clear = async () => {
    await clearEntries();
    setText(await buildReport());
    setNote('Log cleared.');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root}>
        <View style={s.header}>
          <Text style={s.title}>Report a problem</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close report">
            <Text style={s.close}>Close</Text>
          </Pressable>
        </View>
        <Text style={s.help}>
          This is a technical log saved on your phone. Nothing is sent unless you tap Send report and pick where it goes.
          It has no player names.
        </Text>
        <ScrollView style={s.box} contentContainerStyle={{ padding: 12 }}>
          <Text selectable style={s.mono}>{text}</Text>
        </ScrollView>
        {!!note && <Text style={s.note}>{note}</Text>}
        <View style={s.buttons}>
          <Pressable style={s.primary} onPress={send}><Text style={s.primaryText}>Send report</Text></Pressable>
          <Pressable style={s.secondary} onPress={clear}><Text style={s.secondaryText}>Clear log</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 28, gap: 12, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.text, fontSize: 26, fontWeight: '900' },
  close: { color: colors.accent, fontSize: 18, fontWeight: '700' },
  help: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  box: { flex: 1, backgroundColor: colors.panel, borderRadius: 12 },
  mono: { color: colors.text, fontSize: 12, lineHeight: 17, fontFamily: 'Courier' },
  note: { color: colors.accent, textAlign: 'center', fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 12 },
  primary: { flex: 2, backgroundColor: colors.accent, borderRadius: 14, padding: 16, alignItems: 'center' },
  primaryText: { color: colors.onAccent, fontSize: 18, fontWeight: '800' },
  secondary: { flex: 1, borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.accent2 },
  secondaryText: { color: colors.accent2, fontSize: 16, fontWeight: '700' },
});
