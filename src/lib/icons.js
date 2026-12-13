import { Banknote, Landmark, LifeBuoy, PiggyBank, Smartphone, TrendingUp, Utensils, Wallet } from 'lucide-react'

/** Picks an icon for a wallet from its name. */
export const walletIcon = (name = '') => {
  const n = name.toLowerCase()
  if (/tabung|saving|celeng/.test(n)) return PiggyBank
  if (/bank|bca|bri|bni|mandiri|jago|seabank|blu/.test(n)) return Landmark
  if (/tunai|cash|kas/.test(n)) return Banknote
  if (/gopay|ovo|dana|shopee|linkaja|e-?wallet/.test(n)) return Smartphone
  if (/darurat|emergency/.test(n)) return LifeBuoy
  if (/invest|saham|reksa|emas|gold/.test(n)) return TrendingUp
  if (/jajan|makan|food/.test(n)) return Utensils
  return Wallet
}
