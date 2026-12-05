import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../lib/AppContext';
import { canEdit } from '../lib/data';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

type Tab = 'timeline' | 'scrapbook' | 'family';

const TABS: { key: Tab; label: string; href: Href }[] = [
  { key: 'timeline', label: 'Home', href: '/' },
  { key: 'scrapbook', label: 'Memories', href: '/scrapbook' },
  { key: 'family', label: 'Family', href: '/family' },
];

/** Floating rounded tab bar: soft cells, the current one filled in blue, a coral + cell for parents. */
export function BottomBar({ active }: { active: Tab }) {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const showAdd = canEdit(child?.role);
  const pad = Math.max(insets.bottom, 6);

  return (
    <View style={[s.bar, { marginBottom: pad }]}>
      {TABS.map(({ key, label, href }) => {
        const on = key === active;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => !on && router.replace(href)}
            style={[s.cell, on && { backgroundColor: colors.sage }]}
          >
            <Text style={[s.label, on && { color: colors.onSage, fontFamily: fonts.display }]}>{label}</Text>
          </Pressable>
        );
      })}
      {showAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a milestone"
          onPress={() => router.push('/add')}
          style={({ pressed }) => [s.cell, s.add, pressed && { backgroundColor: colors.clay }]}
        >
          <Text style={s.plus}>+</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  bar: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    marginHorizontal: 14,
    marginTop: 6,
    borderRadius: 32,
    backgroundColor: colors.paper,
    shadowColor: '#3B3530',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  cell: { flex: 1, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  add: { backgroundColor: colors.coral },
  plus: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, color: colors.ink },
}));
