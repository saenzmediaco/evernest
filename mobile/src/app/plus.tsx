import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NestSymbol } from '../components/Logo';
import { PrivacySheet } from '../components/PrivacyView';
import { useApp } from '../lib/AppContext';
import { lifetimeLeft, syncPlus } from '../lib/data';
import { type PlusReason, usePlan } from '../lib/PlanContext';
import { buy, freeTrialText, loadPlusPackages, type PlusPackages, purchasesAvailable, restore } from '../lib/purchases';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift } from '../theme';

// Brand colors (official palette). The Plus screen keeps them whatever a nest's theme is.
const CORAL = '#F06455';
const YELLOW = '#FFBE45';
const TEAL = '#36A99A';
const NAVY = '#29364D';

/** Apple's standard terms of use for apps, which cover subscriptions sold in the App Store. */
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

type OptionId = 'yearly' | 'monthly' | 'lifetime';
type Option = { id: OptionId; name: string; price: string; detail: string; tag: string; button: string; trial?: string | null };

/** The three ways to get Plus. Prices come from the App Store when it answers, else the planned prices. */
function makeOptions(p: PlusPackages | null, left: number | null): Option[] {
  const yearly = p?.annual?.product.priceString ?? '$39.99';
  const monthly = p?.monthly?.product.priceString ?? '$4.99';
  const lifetime = p?.lifetime?.product.priceString ?? '$99.99';
  const trial = p ? freeTrialText(p.annual) : '7 days free';
  const perMonth = p?.annual ? p.annual.product.pricePerMonthString : '$3.33';
  const list: Option[] = [
    {
      id: 'yearly',
      name: 'Yearly',
      price: `${yearly} a year`,
      detail: trial ? `${trial}, then ${perMonth ?? yearly} a month` : `${perMonth ?? yearly} a month, billed yearly`,
      tag: 'Save 33%',
      button: trial ? 'Start your free trial' : 'Subscribe yearly',
      trial,
    },
    { id: 'monthly', name: 'Monthly', price: `${monthly} a month`, detail: 'Cancel any time', tag: '', button: 'Subscribe monthly' },
  ];
  const lifetimeOpen = (left === null || left > 0) && (!p || !!p.lifetime);
  if (lifetimeOpen) {
    list.push({
      id: 'lifetime',
      name: 'Founding family',
      price: `${lifetime} once`,
      detail: left !== null && left <= 100 ? `Plus forever. Only ${left} founding places left.` : 'Plus forever. Only for the first 500 families.',
      tag: 'Limited',
      button: 'Become a founding family',
    });
  }
  return list;
}

const BENEFITS: [string, string][] = [
  ['Unlimited video', 'Clips up to 10 minutes, as many as you like.'],
  ['Every child, one place', 'A nest for each of your children.'],
  ['Monthly recaps and Ask', 'A story of every month, and answers from your memories.'],
  ['Unlimited story help and letters', 'Help with the words, and letters for every birthday.'],
  ['The whole family', 'No limit on grandparents and family. Your co-parent gets Plus too.'],
  ['Voice notes', 'Record first laughs, babbles and the story in your own voice.'],
  ['All color themes', 'Pick any of the colors for each child.'],
];

function headline(reason: string | undefined, name: string): [string, string] {
  switch (reason as PlusReason) {
    case 'child':
      return ['Add another child to your nest', 'The free plan covers one child. Plus keeps every child’s story in one place.'];
    case 'video':
      return ['Keep every video', 'You’ve used the free plan’s 10 videos. Plus adds unlimited video.'];
    case 'video_long':
      return ['Save the whole clip', 'The free plan keeps videos up to 1 minute. Plus keeps clips up to 10 minutes.'];
    case 'family':
      return ['Room for the whole family', 'The free plan includes 5 family members. Plus has no limit.'];
    case 'letter':
      return [`Write ${name} more letters`, 'The free plan includes one letter. Plus adds as many as you like.'];
    case 'story':
      return ['More help with the words', 'You’ve used this month’s 5 free story helps. Plus makes it unlimited.'];
    case 'ask':
      return [`Ask about ${name}’s memories`, 'Ask finds moments and answers questions from what you’ve saved. It’s part of Plus.'];
    case 'recap':
      return [`A recap of every month`, 'Your free recap is used. With Plus, a story of each month is ready to keep and share.'];
    case 'voice':
      return ['Keep their voice', `Voice notes are part of Plus. Save ${name}’s first laughs and babbles, or tell the story in your own words.`];
    case 'theme':
      return ['All the colors', 'The free plan includes EverNest, Sky and Blossom. Plus opens every color.'];
    default:
      return ['EverNest Plus', 'Everything in EverNest, for every child and the whole family.'];
  }
}

/** The EverNest Plus screen: what Plus adds, the three ways to get it, restore, terms and privacy. */
export default function Plus() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const plan = usePlan();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [pick, setPick] = useState<OptionId>('yearly');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [title, sub] = headline(reason, child?.name ?? 'your child');
  const [packages, setPackages] = useState<PlusPackages | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [loading, setLoading] = useState(purchasesAvailable());
  const [busy, setBusy] = useState(false);
  const options = makeOptions(packages, left);
  const option = options.find((o) => o.id === pick) ?? options[0];
  const hasPlus = plan.plus && plan.active;
  const canBuy = purchasesAvailable() && !!packages;

  useEffect(() => {
    let alive = true;
    lifetimeLeft().then((n) => alive && setLeft(n));
    if (purchasesAvailable()) {
      loadPlusPackages()
        .then((p) => alive && setPackages(p))
        .finally(() => alive && setLoading(false));
    }
    return () => {
      alive = false;
    };
  }, []);

  function notYet() {
    Dialog.alert(
      'Purchases aren’t open here',
      purchasesAvailable()
        ? 'The App Store didn’t answer. Check your connection and try again in a moment.'
        : 'Buying Plus works in the EverNest app from TestFlight or the App Store, not in this preview.',
    );
  }

  /** Tells the server about the purchase so Plus turns on now, then reloads the plan. */
  async function turnOn() {
    await syncPlus().catch(() => false);
    await plan.refresh();
  }

  async function purchase() {
    if (busy) return;
    const pkg = option.id === 'yearly' ? packages?.annual : option.id === 'monthly' ? packages?.monthly : packages?.lifetime;
    if (!canBuy || !pkg) return notYet();
    setBusy(true);
    try {
      if ((await buy(pkg)) === 'bought') {
        await turnOn();
        Dialog.alert('Welcome to EverNest Plus', 'Thank you. Everything in Plus is ready for your family now.', [{ text: 'OK', onPress: () => router.back() }]);
      }
    } catch (e) {
      Dialog.alert('The purchase didn’t go through', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function restoreNow() {
    if (busy) return;
    if (!purchasesAvailable()) return notYet();
    setBusy(true);
    try {
      const found = await restore();
      if (found) {
        await turnOn();
        Dialog.alert('Plus is back on', 'We found your EverNest Plus purchase.', [{ text: 'OK', onPress: () => router.back() }]);
      } else {
        Dialog.alert('Nothing to restore', 'No EverNest Plus purchase was found for the Apple account on this phone.');
      }
    } catch (e) {
      Dialog.alert('Couldn’t restore', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <PrivacySheet visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 18, paddingBottom: insets.bottom + 28, gap: 16 }}>
        <View style={s.topRow}>
          <NestSymbol size={44} crop />
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} hitSlop={10} style={s.close}>
            <Text style={s.closeText}>Not now</Text>
          </Pressable>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={s.kicker}>EverNest Plus</Text>
          <Text accessibilityRole="header" style={s.h1}>{hasPlus ? 'You have EverNest Plus' : title}</Text>
          <Text style={s.sub}>{hasPlus ? 'Thank you for keeping your family’s memories with us.' : sub}</Text>
        </View>

        <View style={s.card}>
          {BENEFITS.map(([b, d], i) => (
            <View key={b} style={s.benefit}>
              <View style={[s.dot, { backgroundColor: [CORAL, TEAL, YELLOW, '#536ACB'][i % 4] }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.benefitTitle}>{b}</Text>
                <Text style={s.benefitText}>{d}</Text>
              </View>
            </View>
          ))}
        </View>

        {hasPlus ? (
          <Pressable accessibilityRole="button" onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {})} style={s.cta}>
            <Text style={s.ctaText}>Manage subscription</Text>
          </Pressable>
        ) : (
          <>
            <View style={{ gap: 10 }} accessibilityRole="radiogroup">
              {options.map((o) => {
                const on = o.id === pick;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${o.name}, ${o.price}. ${o.detail}`}
                    onPress={() => setPick(o.id)}
                    style={[s.option, on && { borderColor: CORAL, backgroundColor: colors.paper }]}
                  >
                    <View style={[s.radio, on && { borderColor: CORAL }]}>{on ? <View style={s.radioIn} /> : null}</View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Text style={s.optName}>{o.name}</Text>
                        {o.tag ? (
                          <View style={[s.tag, { backgroundColor: o.id === 'lifetime' ? '#A9D5C8' : YELLOW }]}>
                            <Text style={s.tagText}>{o.tag}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={s.optPrice}>{o.price}</Text>
                      <Text style={s.optDetail}>{o.detail}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: busy || loading }}
              onPress={purchase}
              disabled={busy || loading}
              style={({ pressed }) => [s.cta, (pressed || busy || loading) && { opacity: 0.85 }]}
            >
              {busy || loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.ctaText}>{option.button}</Text>}
            </Pressable>
            <Text style={s.fine}>
              {option.id === 'lifetime'
                ? 'One payment to your Apple account. No renewal.'
                : `${option.trial ? `${option.trial}, then ${option.price}. ` : ''}Payment is charged to your Apple account. It renews automatically unless you cancel at least 24 hours before the end of the period. Manage or cancel any time in your App Store settings.`}
            </Text>
          </>
        )}

        <Text style={s.promise}>Your memories are never locked away. If you stop Plus, everything you saved stays here to see, share and download.</Text>

        <View style={s.links}>
          <Pressable accessibilityRole="button" onPress={restoreNow} hitSlop={6}>
            <Text style={s.link}>Restore purchases</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL).catch(() => {})} hitSlop={6}>
            <Text style={s.link}>Terms of use</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => setShowPrivacy(true)} hitSlop={6}>
            <Text style={s.link}>Privacy</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 22, backgroundColor: colors.paperWarm },
  closeText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  kicker: { ...fonts.bodyBold, fontSize: 14, color: CORAL },
  h1: { ...fonts.display, fontSize: 30, lineHeight: 34, color: colors.ink },
  sub: { ...fonts.body, fontSize: 16, lineHeight: 22, color: colors.muted },
  card: { ...lift(mode), padding: 16, borderRadius: 22, backgroundColor: colors.paper, gap: 14 },
  benefit: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  benefitTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  benefitText: { ...fonts.body, fontSize: 14, lineHeight: 19, color: colors.muted },
  option: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 20, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.paperWarm },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  radioIn: { width: 11, height: 11, borderRadius: 6, backgroundColor: CORAL },
  optName: { ...fonts.bodyBold, fontSize: 16, color: colors.ink },
  optPrice: { ...fonts.heading, fontSize: 18, color: colors.ink },
  optDetail: { ...fonts.body, fontSize: 13, color: colors.muted },
  tag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { ...fonts.bodyBold, fontSize: 11, color: NAVY },
  cta: { minHeight: 54, borderRadius: 27, backgroundColor: CORAL, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  ctaText: { ...fonts.bodyBold, fontSize: 17, color: '#FFFFFF' },
  fine: { ...fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, textAlign: 'center' },
  promise: { ...fonts.bodySemi, fontSize: 14, lineHeight: 20, color: colors.ink, textAlign: 'center', paddingHorizontal: 8 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  link: { ...fonts.bodyBold, fontSize: 14, color: colors.muted, textDecorationLine: 'underline' },
}));
