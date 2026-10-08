import React, { createContext, useContext, useMemo } from 'react';

/**
 * Currency Configuration & Formatting
 * Fixed to Indian Rupee (INR / ₹) for domestic storefront operations.
 * Monetary integrity is preserved using integer paise.
 */
export interface CurrencyConfig {
  code: string;
  symbol: string;
  label: string;
  flag: string;
}

export const INR_CURRENCY_CONFIG: CurrencyConfig = {
  code: 'INR',
  symbol: '₹',
  label: 'INR (₹)',
  flag: '🇮🇳',
};

interface CurrencyContextValue {
  currency: string;
  setCurrency: (code: string) => void;
  currencyConfig: CurrencyConfig;
  currencies: CurrencyConfig[];
  rates: Record<string, number>;
  isLoadingRates: boolean;
  formatPrice: (paise: number) => string;
  formatDualPrice: (paise: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

/**
 * Formats integer paise into clean INR currency string, e.g. 89900 paise -> ₹899
 */
export function formatPaiseToInr(paise: number): string {
  if (typeof paise !== 'number' || isNaN(paise)) return '₹0';
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency: 'INR',
      setCurrency: () => {
        // No-op: Storefront is locked to INR
      },
      currencyConfig: INR_CURRENCY_CONFIG,
      currencies: [INR_CURRENCY_CONFIG],
      rates: { INR: 1 },
      isLoadingRates: false,
      formatPrice: formatPaiseToInr,
      formatDualPrice: formatPaiseToInr,
    }),
    []
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext);
  if (!context) {
    return {
      currency: 'INR',
      setCurrency: () => {},
      currencyConfig: INR_CURRENCY_CONFIG,
      currencies: [INR_CURRENCY_CONFIG],
      rates: { INR: 1 },
      isLoadingRates: false,
      formatPrice: formatPaiseToInr,
      formatDualPrice: formatPaiseToInr,
    };
  }
  return context;
}
