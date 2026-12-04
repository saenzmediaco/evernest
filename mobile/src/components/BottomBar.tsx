import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { NestIcon, PlusIcon, TimelineIcon } from './Icons';

export function BottomBar({ active }: { active: 'timeline' | 'nest' }) {
  const insets = useSafeAreaInsets();
  const tint = (on: boolean) => (on ? colors.sage : colors.tabIdle);
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'timeline' }}
        onPress={() => active !== 'timeline' && router.replace('/')}
        style={s.tab}
      >
        <TimelineIcon color={tint(active === 'timeline')} />
        <Text style={[s.tabText, { color: tint(active === 'timeline') }]}>Timeline</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Add a milestone" onPress={() => router.push('/add')} style={s.add}>
        <PlusIcon />
      </Pressable>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'nest' }}
        onPress={() => active !== 'nest' && router.replace('/nest')}
        style={s.tab}
      >
        <NestIcon color={tint(active === 'nest')} />
        <Text style={[s.tabText, { color: tint(active === 'nest') }]}>Nest</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tab: { width: 80, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabText: { fontFamily: fonts.bodyBold, fontSize: 11 },
  add: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    shadowColor: colors.sage,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});
