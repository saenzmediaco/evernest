import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../lib/AppContext';
import { canEdit } from '../lib/data';
import { fonts, raised } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { schemeById, type Mode } from '../themes';
import { Glass, useGlassAvailable } from './Glass';
import { BookIcon, FamilyIcon } from './Icons';
import { NestSymbol } from './Logo';
import { tap, tick } from '../lib/haptics';

const ICONS = { scrapbook: BookIcon, family: FamilyIcon };

type Tab = 'timeline' | 'scrapbook' | 'family';

const TABS: { key: Tab; label: string; href: Href }[] = [
  { key: 'timeline', label: 'Home', href: '/' },
  { key: 'scrapbook', label: 'Memories', href: '/scrapbook' },
  { key: 'family', label: 'Family', href: '/family' },
];

const BAR = 60;
const ASK = 48;
const GAP = 10;

/** The selected tab is told apart by the color of its icon and name alone, so the glass behind it stays clear. */
const SELECTED: Record<Mode, string> = { light: '#C83F2F', dark: '#F47A6C' };

/** Space to leave at the bottom of a scrolling screen so its end isn't hidden under the floating bar. */
export function useBottomBarSpace(withAsk = false) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 8) + BAR + (withAsk ? ASK + GAP : 0) + 40;
}

/**
 * Floating Liquid Glass tab bar (Home · Memories · Family) with a round glass + beside it.
 * It sits over the screen, so photos scroll underneath. Pass `ask` to float the Ask bar above it.
 */
export function BottomBar({ active, ask }: { active: Tab; ask?: string }) {
  const s = useStyles();
  const { mode, colors: page } = useTheme();
  // The menu and + always use the EverNest brand colors, whatever color theme the nest has.
  const colors = schemeById('evernest')[mode];
  const glass = useGlassAvailable();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const showAdd = canEdit(child?.role);
  const pad = Math.max(insets.bottom, 8);

  return (
    <>
    {/* Soft fade so the page melts away behind the floating menu instead of being cut off */}
    <LinearGradient
      pointerEvents="none"
      colors={[`${page.cream}00`, `${page.cream}E6`, page.cream]}
      locations={[0, 0.55, 1]}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: pad + BAR + (ask ? ASK + GAP : 0) + 36 }}
    />
    <View pointerEvents="box-none" style={[s.wrap, { paddingBottom: pad }]}>
      {ask ? (
        <Pressable accessibilityRole="button" accessibilityLabel={ask} onPress={() => router.push('/search')}>
          <Glass frost interactive fallback={colors.paper} style={s.ask}>
            <Text style={s.askText} numberOfLines={1}>{ask}</Text>
          </Glass>
        </Pressable>
      ) : null}
      <View style={s.row}>
        <Glass frost fallback={colors.paper} style={s.bar}>
          {TABS.map(({ key, label, href }) => {
            const on = key === active;
            return (
              <Pressable
                key={key}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={label}
                onPress={() => {
                  if (on) return;
                  tick();
                  router.replace(href);
                }}
                style={s.cell}
              >
                {key === 'timeline' ? (
                  // Home is the EverNest logo itself: the crossing-ribbons nest, in one color like the other menu icons.
                  <NestSymbol size={30} crop color={on ? SELECTED[mode] : colors.ink} />
                ) : (
                  (() => {
                    const Icon = ICONS[key];
                    return <Icon size={21} color={on ? SELECTED[mode] : colors.ink} />;
                  })()
                )}
                <Text style={[s.label, on && s.labelOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </Glass>
        {showAdd && (
          <Pressable accessibilityRole="button" accessibilityLabel="Add a milestone" onPress={() => {
            tap();
            router.push('/add');
          }}>
            <Glass interactive tint={colors.coral} fallback={colors.coral} style={[s.add, !glass && raised(colors.coral, mode)]}>
              <Text style={s.plus}>+</Text>
            </Glass>
          </Pressable>
        )}
      </View>
    </View>
    </>
  );
}

const useStyles = makeStyles((_theme, mode) => {
  const colors = schemeById('evernest')[mode];
  return {
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, gap: GAP },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { flex: 1, flexDirection: 'row', height: BAR, padding: 5, borderRadius: BAR / 2 },
  cell: { flex: 1, borderRadius: (BAR - 10) / 2, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { ...fonts.bodyBold, fontSize: 11, letterSpacing: 0.1, color: colors.ink },
  labelOn: { color: SELECTED[mode] },
  add: { width: BAR, height: BAR, borderRadius: BAR / 2, alignItems: 'center', justifyContent: 'center' },
  plus: { ...fonts.display, fontSize: 34, lineHeight: 40, color: '#FFFFFF' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, height: ASK, paddingHorizontal: 18, borderRadius: ASK / 2 },
  askSpark: { ...fonts.display, fontSize: 18, color: colors.coral },
  askText: { flex: 1, ...fonts.bodySemi, fontSize: 15, color: colors.muted },
  };
});
