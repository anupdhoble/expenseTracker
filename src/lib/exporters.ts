import type { AppData, Category } from '../types'

const csvCell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

export function toCSV(data: AppData): string {
  const cats = new Map<string, Category>(data.categories.map((c) => [c.id, c]))
  const head = ['Date', 'Type', 'Category', 'Amount (INR)', 'Payment method', 'Description', 'Notes']
  const rows = data.transactions.map((t) => [
    t.date, t.type, cats.get(t.categoryId)?.name ?? '', (t.amount / 100).toFixed(2), t.paymentMethod, t.description, t.notes ?? '',
  ])
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
}

export const toJSON = (data: AppData) => JSON.stringify({ app: 'SpendWise', exportedAt: new Date().toISOString(), ...data }, null, 2)

type DownloadsNS = { save: (o: { filename: string; data: string | Blob }) => Promise<unknown> }
type ClaudeWin = { claude?: { use?: (n: string) => Promise<unknown> } }

/** Save a file: uses the host's download capability when embedded, else a normal browser download. */
export async function saveFile(filename: string, text: string, mime: string): Promise<boolean> {
  const host = (window as unknown as ClaudeWin).claude
  if (host?.use) {
    try {
      const dl = (await Promise.race([host.use('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))])) as DownloadsNS | null
      if (dl) {
        await dl.save({ filename, data: new Blob([text], { type: mime }) })
        return true
      }
    } catch {
      return false
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    return false
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
