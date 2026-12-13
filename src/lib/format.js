const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 })
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatRp = (n) => rupiah.format(Number(n) || 0)

/** "2026-12-13" -> "13 Des 2026"; parsed as a local date so it never shifts a day. */
export const formatDate = (iso) => {
  if (!iso) return 'Tanpa tanggal'
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number)
  return shortDate.format(new Date(y, m - 1, d))
}

/** Sorts newest first; transactions without a date go last. */
export const byDateDesc = (a, b) =>
  (!a.tanggal - !b.tanggal) || String(b.tanggal).localeCompare(String(a.tanggal)) || String(b.createdAt).localeCompare(String(a.createdAt))

export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Turns an axios error into a message for the user. The backend answers validation
 * errors with {"error": "..."}; anything without a response means the server is unreachable.
 */
export const getErrorMessage = (e, fallback = 'Terjadi kesalahan, coba lagi') => {
  if (!e?.response) return 'Tidak dapat terhubung ke server. Pastikan backend berjalan.'
  const data = e.response.data
  if (typeof data === 'string' && data.trim()) return data
  return data?.error || data?.message || fallback
}
