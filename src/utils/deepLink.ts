import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Remembers a protected URL the user landed on while logged out (e.g. the email
// "Track pickup" link -> /OrderTracking?bookingId=...), so that after they log in
// we can send them straight to it instead of dropping them on the dashboard.
let pendingUrl: string | null = null;

// True when the app was opened via a referral link (?ref=CODE). Used to send a
// logged-out visitor to Login (the signup form) even when the link's path has no
// matching route and would otherwise resolve to NotFound.
let pendingReferral = false;
let pendingReferralCode: string | null = null;

// The referral code in a link, if any.
// Path style:  karmacoin://r/CODE,  https://karmaverse.earth/r/CODE
// Query style: https://karmaverse.earth/login?ref=CODE  (what the share sheet builds)
// Codes look like NAME-KARMA-XXXX: letters, digits and hyphens.
export function referralCodeFromUrl(url?: string | null): string | null {
  if (!url) return null;
  const q = url.match(/[?&]ref=([A-Za-z0-9-]+)/);
  if (q) return q[1].toUpperCase();
  const p = url.match(/^karmacoin:\/\/r\/([A-Za-z0-9-]+)/i) || url.match(/\/r\/([A-Za-z0-9-]+)/);
  return p ? p[1].toUpperCase() : null;
}

function rememberReferral(code: string): void {
  pendingReferral = true;
  pendingReferralCode = code;
  AsyncStorage.setItem('pendingReferralCode', code).catch(() => {});
}

// Native: a referral link opened while logged out. Remembers the code for the
// signup form and returns it, or null if the link isn't a referral link.
export function captureReferralLink(url: string | null): string | null {
  const code = referralCodeFromUrl(url);
  if (code) rememberReferral(code);
  return code;
}

// Authenticated routes worth returning to after login, keyed by lower-case path.
// The path is matched case-insensitively against window.location.pathname; the
// value is the exact route name to open (route names are case-sensitive, so
// /carbonfootprint must still open CarbonFootprint).
const PROTECTED_ROUTES: Record<string, string> = {
  '/ordertracking': 'OrderTracking',
  '/bookingdetails': 'BookingDetails',
  '/wallet': 'Wallet',
  '/orders': 'Orders',
  '/profile': 'Profile',
  '/redeem': 'Redeem',
  '/redeemhistory': 'RedeemHistory',
  '/quiz': 'Quiz',
  '/referral': 'Referral',
  '/schedulepickup': 'SchedulePickup',
  '/store': 'Store',
  '/knowledgehub': 'KnowledgeHub',
  '/donation': 'Donation',
  '/transfer': 'Transfer',
  '/carbonfootprint': 'CarbonFootprint',
  '/carbonassessment': 'CarbonAssessment',
  '/carbonjourney': 'CarbonJourney',
  '/carboninsights': 'CarbonInsights',
};
const PROTECTED = Object.keys(PROTECTED_ROUTES);

// Screens inside the tab navigator, which a navigate from the root stack must name
// through 'App'.
const TAB_SCREENS = ['Dashboard', 'Orders', 'Wallet', 'Store'];

function rememberIfProtected(pathname: string, search: string): void {
  const path = (pathname || '').replace(/\/+$/, '').toLowerCase();
  if (PROTECTED.some((p) => path === p || path.startsWith(p + '/'))) {
    pendingUrl = pathname + search;
  }
}

// Capture as early as possible (before the router rewrites the URL). No-op unless
// the current URL is a protected route on web.
export function capturePendingDeepLink(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  // Referral link opened while logged out. The share link is /login?ref=CODE (older
  // links used /register?ref=CODE, which has no route and lands on NotFound). Grab the
  // code here, before the router rewrites the URL and drops the query string, and store
  // it under the same key the signup form reads. Also flag it so onReady can send the
  // user to Login regardless of the path they arrived on.
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref && ref.trim()) rememberReferral(ref.trim().toUpperCase());
  } catch (_) { /* URL not parseable */ }

  rememberIfProtected(window.location.pathname, window.location.search);
}

// Native: an App Link (https://karmaverse.earth/Wallet, an email "Track pickup" link)
// opened while logged out. Returns true if it was a protected link and was remembered.
export function capturePendingAppLink(url: string | null): boolean {
  const m = url?.match(/^https:\/\/karmaverse\.earth(\/[^?#]*)(\?[^#]*)?/i);
  if (!m) return false;
  rememberIfProtected(m[1], m[2] || '');
  return !!pendingUrl;
}

// Remember a protected screen to open after login — used by logged-out teasers
// (e.g. the landing page's carbon footprint card) that send the visitor to Login.
export function setPendingDeepLink(path: string): void {
  pendingUrl = path;
}

export function hasPendingReferral(): boolean {
  return pendingReferral;
}

export function getPendingReferralCode(): string | null {
  return pendingReferralCode;
}

export function clearPendingDeepLink(): void {
  pendingUrl = null;
  pendingNav = null;
}

export function hasPendingDeepLink(): boolean {
  return !!pendingUrl || !!pendingNav;
}

// A screen that asks the user to log in (e.g. EventHub's "Log in to register")
// remembers exactly where to come back to, including route params.
let pendingNav: { name: string; params?: Record<string, any> } | null = null;

export function rememberReturnTo(name: string, params?: Record<string, any>): void {
  pendingNav = { name, params };
}

// After a successful login, send the user to the remembered deep link (once).
// Returns true if it navigated. Route name comes from the path; query params
// (e.g. ?bookingId=) become navigation params.
export function consumePendingDeepLink(navigation: any): boolean {
  if (pendingNav && navigation) {
    const target = pendingNav;
    pendingNav = null;
    pendingUrl = null;
    try {
      navigation.navigate(target.name, target.params);
      return true;
    } catch (_) {
      return false;
    }
  }
  if (!pendingUrl || !navigation) return false;
  const url = pendingUrl;
  pendingUrl = null;
  try {
    const qIdx = url.indexOf('?');
    const path = (qIdx >= 0 ? url.slice(0, qIdx) : url).replace(/^\/+|\/+$/g, '');
    if (!path) return false;
    const routeName = PROTECTED_ROUTES['/' + path.toLowerCase()] ?? path;
    const params: Record<string, string> = {};
    const query = qIdx >= 0 ? url.slice(qIdx + 1) : '';
    if (query) {
      query.split('&').forEach((pair) => {
        const [k, v] = pair.split('=');
        if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    if (TAB_SCREENS.includes(routeName)) {
      navigation.navigate('App', { screen: routeName, params });
    } else {
      navigation.navigate(routeName, params);
    }
    return true;
  } catch (_) {
    return false;
  }
}
