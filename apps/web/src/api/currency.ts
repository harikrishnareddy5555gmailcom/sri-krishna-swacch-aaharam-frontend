/**
 * Currency Exchange API Service
 *
 * Uses the free, zero-key public API: https://open.er-api.com/v6/latest/INR
 * Supported currencies for NRI / Global Indian Diaspora shoppers.
 * Authoritative checkout and Razorpay payments ALWAYS remain in INR (paise).
 */

export interface CurrencyConfig {
  code: string;
  symbol: string;
  label: string;
  flag: string;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)', flag: '🇮🇳' },
  { code: 'USD', symbol: '$', label: 'USD ($)', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', flag: '🇬🇧' },
  { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ)', flag: '🇦🇪' },
  { code: 'CAD', symbol: 'CA$', label: 'CAD ($)', flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$', label: 'AUD ($)', flag: '🇦🇺' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)', flag: '🇸🇬' },
];

/** Baseline offline fallback rates relative to 1 INR */
export const DEFAULT_INR_RATES: Record<string, number> = {
  INR: 1,
  USD: 0.0118,
  EUR: 0.0110,
  GBP: 0.0093,
  AED: 0.0435,
  CAD: 0.0162,
  AUD: 0.0182,
  SGD: 0.0158,
};

const CACHE_KEY = 'vishkaraa_currency_rates_v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface CachedRates {
  timestamp: number;
  rates: Record<string, number>;
}

export async function fetchLiveExchangeRates(): Promise<Record<string, number>> {
  // 1. Check local cache
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as CachedRates;
      if (Date.now() - cached.timestamp < CACHE_TTL_MS && cached.rates && cached.rates.USD) {
        return { ...DEFAULT_INR_RATES, ...cached.rates };
      }
    }
  } catch {
    // Ignore storage errors
  }

  // 2. Fetch from Open Exchange Rates API
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/INR', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Currency API HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data.result === 'success' && data.rates) {
      const freshRates: Record<string, number> = {
        INR: 1,
        USD: data.rates.USD || DEFAULT_INR_RATES.USD,
        EUR: data.rates.EUR || DEFAULT_INR_RATES.EUR,
        GBP: data.rates.GBP || DEFAULT_INR_RATES.GBP,
        AED: data.rates.AED || DEFAULT_INR_RATES.AED,
        CAD: data.rates.CAD || DEFAULT_INR_RATES.CAD,
        AUD: data.rates.AUD || DEFAULT_INR_RATES.AUD,
        SGD: data.rates.SGD || DEFAULT_INR_RATES.SGD,
      };

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), rates: freshRates })
        );
      } catch {}

      return freshRates;
    }
  } catch (err) {
    console.warn('[CurrencyAPI] Failed to fetch live exchange rates, using defaults:', err);
  }

  return DEFAULT_INR_RATES;
}

/**
 * Converts INR paise to the given currency and formats with standard currency symbol.
 */
export function formatPaiseToCurrency(
  paise: number,
  currencyCode: string,
  rates: Record<string, number>
): string {
  const inrRupees = paise / 100;
  const cfg = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode) ?? SUPPORTED_CURRENCIES[0]!;

  if (currencyCode === 'INR') {
    return `₹${inrRupees.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })}`;
  }

  const rate = rates[currencyCode] || DEFAULT_INR_RATES[currencyCode] || 1;
  const converted = inrRupees * rate;
  const symbol = cfg?.symbol ?? '₹';

  return `${symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
