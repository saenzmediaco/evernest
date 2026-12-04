import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../lib/AppContext';
import { canEdit } from '../lib/data';
import { colors, fonts } from '../theme';
import { BookIcon, FamilyIcon, PlusIcon, TimelineIcon } from './Icons';

type Tab = 'timeline' | 'scrapbook' | 'family';

const TABS: { key: Tab; label: string; href: Href; Icon: typeof TimelineIcon }[] = [
  { key: 'timeline', label: 'Timeline', href: '/', Icon: TimelineIcon },
  { key: 'scrapbook', label: 'Scrapbook', href: '/scrapbook', Icon: BookIcon },
  { key: 'family', label: 'Family', href: '/family', Icon: FamilyIcon },
];

export function BottomBar({ active }: { active: Tab }) {
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const showAdd = canEdit(child?.role);

  const tab = ({ key, label, href, Icon }: (typeof TABS)[number]) => {
    const on = key === active;
    const tint = on ? colors.sage : colors.tabIdle;
    return (
      <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => !on && router.replace(href)} style={s.tab}>
        <Icon color={tint} />
        <Text style={[s.tabText, { color: tint }]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {tab(TABS[0])}
      {tab(TABS[1])}
      {showAdd && (
        <Pressable accessibilityRole="button" accessibilityLabel="Add a milestone" onPress={() => router.push('/add')} style={s.add}>
          <PlusIcon />
        </Pressable>
      )}
      {tab(TABS[2])}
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
  tab: { width: 76, height: 52, alignItems: 'center', justifyContent: 'center', gap: 3 },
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
