import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, lift } from '../theme';
import { NestSymbol, Wordmark } from './Logo';

const CREAM = '#FFF4E7';
const YELLOW = '#FFBE45';

/**
 * The EverNest Plus members' card: deep navy, the ribbon nest, the nest's name and the kind of membership.
 * Shown in Settings for Plus members and as the picture at the top of the Plus screen.
 */
export function MemberCard({ nest, status, style }: { nest: string; status: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`EverNest Plus card. ${nest}. ${status}.`} style={[s.card, lift('light', 'high'), style]}>
      <LinearGradient colors={['#34466A', '#29364D', '#1B2436']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={s.symbol}>
        <NestSymbol size={190} />
      </View>
      {/* A soft sheen across the card, like light on a real card */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.09)', 'rgba(255,255,255,0)']}
        locations={[0.25, 0.45, 0.65]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={s.brand}>
        <Wordmark height={15} color={CREAM} />
        <Text style={s.plus}>Plus</Text>
      </View>
      <View style={s.bottom}>
        <Text style={s.nest} numberOfLines={1}>{nest}</Text>
        <Text style={s.status} numberOfLines={1}>{status}</Text>
      </View>
      <View pointerEvents="none" style={s.edge} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { width: '100%', aspectRatio: 1.586, borderRadius: 22, overflow: 'hidden', backgroundColor: '#29364D', padding: 20, justifyContent: 'space-between' },
  symbol: { position: 'absolute', right: -46, top: -34, opacity: 0.95 },
  brand: { flexDirection: 'row', alignItems: 'flex-end', gap: 7 },
  plus: { ...fonts.bodyBold, fontSize: 15, lineHeight: 17, color: YELLOW },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  nest: { ...fonts.bodyBold, fontSize: 16, color: CREAM, flexShrink: 1 },
  status: { ...fonts.bodySemi, fontSize: 12, color: 'rgba(255,244,231,0.75)', letterSpacing: 0.2 },
  edge: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)' },
});

/** Short membership line for the card. */
export function memberStatus(info: { live: boolean; own: boolean; source: string | null } | null | undefined): string {
  if (!info?.live) return 'Early family';
  if (info.source === 'lifetime') return 'Founding family';
  return info.own ? 'Member' : 'Through your co-parent';
}
