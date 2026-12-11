export interface TransactionView {
  id: number
  type: 'income' | 'expense'
  amount: string
  transactionDate: string
  personnelId: string | null
  personnelName: string | null
  description: string | null
  category: string | null
  hasReceipt?: boolean
}

export interface TransactionDraft {
  type: 'income' | 'expense'
  amount: string
  transactionDate: string
  personnelId: string | null
  description: string
  category: string
  receipt: File | null
  removeReceipt: boolean
}
