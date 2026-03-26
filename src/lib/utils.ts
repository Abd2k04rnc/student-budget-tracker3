import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Transaction {
  id: string;
  date: number;
  amount: number;
  merchant: string;
  type: 'credit' | 'debit';
  category: string;
  rawSms?: string;
}

export interface CategoryBudget {
  category: string;
  limit: number;
  spent: number;
}

export const CATEGORIES = [
  'Groceries',
  'Food & Dining',
  'Entertainment',
  'Transport',
  'Others'
];

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Groceries': ['big save', 'reliance', 'supermarket', 'mart', 'grocery'],
  'Food & Dining': ['zomato', 'swiggy', 'restaurant', 'cafe', 'food'],
  'Entertainment': ['netflix', 'hotstar', 'jio', 'prime', 'spotify', 'movie'],
  'Transport': ['uber', 'ola', 'auto', 'metro', 'cab'],
};

export function parseSms(sms: string): Partial<Transaction> | null {
  const amountRegex = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{2})?)/i;
  const merchantRegex = /(?:at|to|vpa|info)\s+([^.\n]+)/i;
  
  const amountMatch = sms.match(amountRegex);
  const merchantMatch = sms.match(merchantRegex);
  
  if (!amountMatch) return null;
  
  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  const merchant = merchantMatch ? merchantMatch[1].trim() : 'Unknown Merchant';
  
  let type: 'credit' | 'debit' = 'debit';
  const creditKeywords = ['credited', 'received', 'added'];
  const debitKeywords = ['debited', 'spent', 'paid', 'deducted'];
  
  const lowerSms = sms.toLowerCase();
  if (creditKeywords.some(k => lowerSms.includes(k))) {
    type = 'credit';
  } else if (debitKeywords.some(k => lowerSms.includes(k))) {
    type = 'debit';
  }

  let category = 'Others';
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(k => merchant.toLowerCase().includes(k))) {
      category = cat;
      break;
    }
  }

  return {
    amount,
    merchant,
    type,
    category,
    date: Date.now(),
    rawSms: sms
  };
}

/**
 * A* Search Algorithm for Budget Optimization
 * f(n) = g(n) + h(n)
 * g(n): cost so far (sum of spent in tiers)
 * h(n): heuristic (estimated cost to reach target)
 */
export interface OptimizationResult {
  plan: number[];
  totalSpent: number;
  savings: number;
}

export function optimizeBudget(
  currentBalance: number,
  targetSavings: number,
  days: number,
  tiers: number[]
): OptimizationResult | null {
  // Sort tiers ascending to prioritize lower spending
  const sortedTiers = [...tiers].sort((a, b) => a - b);
  
  interface Node {
    day: number;
    spentSoFar: number;
    path: number[];
    f: number;
  }

  const openList: Node[] = [{
    day: 0,
    spentSoFar: 0,
    path: [],
    f: 0
  }];

  while (openList.length > 0) {
    // Pick node with lowest f
    openList.sort((a, b) => a.f - b.f);
    const current = openList.shift()!;

    if (current.day === days) {
      const finalSavings = currentBalance - current.spentSoFar;
      if (finalSavings >= targetSavings) {
        return {
          plan: current.path,
          totalSpent: current.spentSoFar,
          savings: finalSavings
        };
      }
      continue;
    }

    for (const tier of sortedTiers) {
      const nextSpent = current.spentSoFar + tier;
      const nextBalance = currentBalance - nextSpent;
      
      // Constraint: balance cannot drop below zero
      if (nextBalance < 0) continue;

      const nextDay = current.day + 1;
      const remainingDays = days - nextDay;
      
      // Heuristic: minimal possible spending for remaining days
      const h = remainingDays * sortedTiers[0];
      const g = nextSpent;
      
      openList.push({
        day: nextDay,
        spentSoFar: nextSpent,
        path: [...current.path, tier],
        f: g + h
      });
    }

    // Limit search space to prevent infinite loops/memory issues in browser
    if (openList.length > 1000) break;
  }

  return null;
}
