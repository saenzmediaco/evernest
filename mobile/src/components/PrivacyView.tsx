import { Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from './Icons';
import { Body, Title } from './ui';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED, SUPPORT_EMAIL } from '../lib/privacy';
import { fonts, lift } from '../theme';

/** The privacy policy as a full-screen sheet over whatever screen opened it (signed in or out). */
export function PrivacySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <PrivacyView onClose={onClose} />
    </Modal>
  );
}

function PrivacyView({ onClose }: { onClose: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.back}>
            <BackIcon />
          </Pressable>
          <Title>Privacy</Title>
        </View>
        <Body muted>Last updated {PRIVACY_UPDATED}</Body>
        {PRIVACY_SECTIONS.map((sec) => (
          <View key={sec.title} style={s.card}>
            <Text style={s.h2}>{sec.title}</Text>
            {sec.body.map((p, i) => (
              <Body key={i}>{p}</Body>
            ))}
          </View>
        ))}
        {SUPPORT_EMAIL ? (
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} style={{ alignSelf: 'center', padding: 8 }}>
            <Text style={s.link}>Questions? {SUPPORT_EMAIL}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  card: { ...lift(mode), backgroundColor: colors.paper, borderRadius: 22, padding: 18, gap: 8 },
  h2: { ...fonts.display, fontSize: 19, color: colors.ink },
  link: { ...fonts.bodyBold, fontSize: 14, color: colors.sageDark },
}));
