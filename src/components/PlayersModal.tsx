import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MIN_PLAYERS } from '../engine/game';
import type { Player } from '../engine/types';
import { CONTENT_MAX_WIDTH } from '../layout';
import { colors } from '../theme';

const GROUP_LABEL = { guys: 'Male', girls: 'Female', everyone: 'Everyone' } as const;

/** Lists the players mid-game and lets you take one out (the deck and turn order carry on). */
export default function PlayersModal({
  visible,
  players,
  nextId,
  onRemove,
  onClose,
}: {
  visible: boolean;
  players: Player[];
  nextId: string;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const canRemove = players.length > MIN_PLAYERS;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.root}>
        <View style={s.header}>
          <Text style={s.title}>Players</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close players">
            <Text style={s.close}>Done</Text>
          </Pressable>
        </View>
        <Text style={s.help}>
          {canRemove
            ? 'Tap Remove to take someone out. The deck, the King count and everyone else’s turn stay as they are.'
            : `A game needs at least ${MIN_PLAYERS} players, so nobody else can be removed.`}
        </Text>
        <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
          {players.map((p) => (
            <View key={p.id} style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{p.name}</Text>
                <Text style={s.sub}>
                  {GROUP_LABEL[p.group]}
                  {p.id === nextId ? ' · draws next' : ''}
                </Text>
              </View>
              {canRemove && (
                <Pressable
                  onPress={() => onRemove(p.id)}
                  style={s.remove}
                  accessibilityLabel={`Remove ${p.name}`}
                >
                  <Text style={s.removeText}>Remove</Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 28, gap: 12, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.accent, fontSize: 28, fontWeight: '900' },
  close: { color: colors.accent2, fontSize: 17, fontWeight: '700' },
  help: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.panel, borderRadius: 14, padding: 14 },
  name: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  remove: { borderWidth: 1.5, borderColor: colors.red, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 14 },
  removeText: { color: '#ff6b6b', fontWeight: '800', fontSize: 14 },
});
