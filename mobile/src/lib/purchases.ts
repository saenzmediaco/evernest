/**
 * App Store purchases for EverNest Plus, through RevenueCat.
 * Needs a real build (TestFlight or the App Store): in Expo Go, or before the RevenueCat key
 * is set, purchases are simply unavailable and the Plus screen says so.
 *
 * The key is RevenueCat's public Apple key (starts with appl_). It is set as the EAS environment
 * variable EXPO_PUBLIC_REVENUECAT_IOS_KEY on expo.dev, so it goes into each build.
 */
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { PURCHASES_ERROR_CODE, type PurchasesError, type PurchasesPackage } from 'react-native-purchases';

const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
export const ENTITLEMENT = 'plus';

let configuredFor: string | null = null;

export function purchasesAvailable(): boolean {
  return Platform.OS === 'ios' && IOS_KEY.startsWith('appl_') && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}

/** Connects purchases to this EverNest account, so a purchase follows the person to any phone. */
export async function startPurchases(userId: string): Promise<void> {
  if (!purchasesAvailable() || configuredFor === userId) return;
  try {
    if (configuredFor === null) {
      Purchases.configure({ apiKey: IOS_KEY, appUserID: userId });
    } else {
      await Purchases.logIn(userId);
    }
    configuredFor = userId;
  } catch {
    // Purchases stay unavailable this session; everything else works.
  }
}

/** On sign-out, so the next person on this phone doesn't get this account's Plus. */
export async function endPurchases(): Promise<void> {
  if (!configuredFor) return;
  try {
    await Purchases.logOut();
  } catch {
    // Already anonymous.
  }
  configuredFor = null;
}

export type PlusPackages = { annual: PurchasesPackage | null; monthly: PurchasesPackage | null; lifetime: PurchasesPackage | null };

/** The yearly, monthly and lifetime options with real App Store prices, or null if unavailable. */
export async function loadPlusPackages(): Promise<PlusPackages | null> {
  if (!configuredFor) return null;
  try {
    const current = (await Purchases.getOfferings()).current;
    if (!current) return null;
    return { annual: current.annual, monthly: current.monthly, lifetime: current.lifetime };
  } catch {
    return null;
  }
}

/** "7 days free" for a free trial, or null. */
export function freeTrialText(p: PurchasesPackage | null): string | null {
  const intro = p?.product.introPrice;
  if (!intro || intro.price > 0) return null;
  const n = intro.periodNumberOfUnits * (intro.cycles || 1);
  const unit = intro.periodUnit.toLowerCase();
  if (unit === 'week') return `${n * 7} days free`;
  return `${n} ${unit}${n === 1 ? '' : 's'} free`;
}

export type BuyResult = 'bought' | 'cancelled';

export async function buy(p: PurchasesPackage): Promise<BuyResult> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(p);
    return customerInfo.entitlements.active[ENTITLEMENT] ? 'bought' : 'cancelled';
  } catch (e) {
    const err = e as PurchasesError;
    if (err?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR || err?.userCancelled) return 'cancelled';
    if (err?.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) throw new Error('Your purchase is waiting for approval. Plus turns on as soon as it goes through.');
    throw new Error(err?.message || 'The purchase didn’t go through. Please try again.');
  }
}

/** Restores purchases made with this Apple account. True when Plus is active. */
export async function restore(): Promise<boolean> {
  const info = await Purchases.restorePurchases();
  return !!info.entitlements.active[ENTITLEMENT];
}
