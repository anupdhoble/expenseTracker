export type TxType = 'expense' | 'income'

export const PAYMENT_METHODS = ['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Net Banking', 'Wallet'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type IconKey =
  | 'utensils' | 'cart' | 'car' | 'bag' | 'home' | 'receipt' | 'film' | 'heart' | 'plane' | 'grad'
  | 'repeat' | 'dots' | 'briefcase' | 'laptop' | 'trending' | 'gift' | 'wallet' | 'coffee' | 'dumbbell'
  | 'paw' | 'baby' | 'fuel' | 'phone' | 'zap' | 'shirt' | 'book'

export interface Category {
  id: string
  name: string
  type: TxType
  color: string
  icon: IconKey
  custom?: boolean
}

export interface Transaction {
  id: string
  type: TxType
  /** Amount in paise (integer) so decimals never drift. */
  amount: number
  categoryId: string
  /** Local date, YYYY-MM-DD */
  date: string
  paymentMethod: PaymentMethod
  description: string
  notes?: string
  createdAt: number
  updatedAt: number
}

export interface Budgets {
  /** Monthly spending limit in paise; 0 = not set */
  monthly: number
  /** Per-category limits in paise, keyed by category id */
  categories: Record<string, number>
}

export interface AppData {
  version: 1
  transactions: Transaction[]
  categories: Category[]
  budgets: Budgets
}

export type TxInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>

export type View = 'dashboard' | 'transactions' | 'budgets' | 'analytics' | 'manage'
