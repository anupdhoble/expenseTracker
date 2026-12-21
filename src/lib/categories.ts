import type { Category } from '../types'

export const CATEGORY_COLORS = [
  '#4fb3e8', '#ff7a1a', '#34d399', '#f472b6', '#a78bfa', '#facc15',
  '#60a5fa', '#fb7185', '#2dd4bf', '#c084fc', '#f97316', '#94a3b8',
]

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food', type: 'expense', color: '#ff7a1a', icon: 'utensils' },
  { id: 'groceries', name: 'Groceries', type: 'expense', color: '#34d399', icon: 'cart' },
  { id: 'transport', name: 'Transportation', type: 'expense', color: '#60a5fa', icon: 'car' },
  { id: 'shopping', name: 'Shopping', type: 'expense', color: '#f472b6', icon: 'bag' },
  { id: 'rent', name: 'Rent', type: 'expense', color: '#a78bfa', icon: 'home' },
  { id: 'bills', name: 'Bills', type: 'expense', color: '#facc15', icon: 'receipt' },
  { id: 'entertainment', name: 'Entertainment', type: 'expense', color: '#fb7185', icon: 'film' },
  { id: 'health', name: 'Health', type: 'expense', color: '#2dd4bf', icon: 'heart' },
  { id: 'travel', name: 'Travel', type: 'expense', color: '#4fb3e8', icon: 'plane' },
  { id: 'education', name: 'Education', type: 'expense', color: '#c084fc', icon: 'grad' },
  { id: 'subscriptions', name: 'Subscriptions', type: 'expense', color: '#f97316', icon: 'repeat' },
  { id: 'other', name: 'Other', type: 'expense', color: '#94a3b8', icon: 'dots' },
  { id: 'salary', name: 'Salary', type: 'income', color: '#34d399', icon: 'briefcase' },
  { id: 'freelance', name: 'Freelance', type: 'income', color: '#4fb3e8', icon: 'laptop' },
  { id: 'investments', name: 'Investments', type: 'income', color: '#a78bfa', icon: 'trending' },
  { id: 'gifts', name: 'Gifts', type: 'income', color: '#f472b6', icon: 'gift' },
  { id: 'other-income', name: 'Other income', type: 'income', color: '#94a3b8', icon: 'wallet' },
]

export const FALLBACK_ID = { expense: 'other', income: 'other-income' } as const
