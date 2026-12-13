/**
 * Identity colours for wallets (dots, bars, chart marks). These steps were checked with
 * the dataviz palette validator (lightness band, colour-blind separation) in this order.
 * They are used in fixed order and never cycled: the 6th wallet onward is neutral.
 */
export const SERIES = [
  { name: 'Ungu', hex: '#8b6cff' },
  { name: 'Hijau', hex: '#14b08a' },
  { name: 'Biru', hex: '#2f8fe6' },
  { name: 'Kuning', hex: '#e0a100' },
  { name: 'Merah muda', hex: '#e8559c' },
]
export const OTHER = { name: 'Lainnya', hex: '#b6bcc8' }
export const MAX_SERIES = SERIES.length
export const seriesAt = (i) => (i < SERIES.length ? SERIES[i] : OTHER)

/** Income / expense colours, validated as a pair. */
export const FLOW = {
  income: { hex: '#14b08a', text: 'text-income-deep', soft: 'bg-income/10' },
  expense: { hex: '#e8604f', text: 'text-expense-deep', soft: 'bg-expense/10' },
}

/** Accent choices in Settings: `hex` for fills, `deep` for text and solid buttons. */
export const ACCENTS = {
  green: { name: 'Hijau', hex: '#1d9e75', deep: '#0f7a5a' },
  blue: { name: 'Biru', hex: '#2f7de1', deep: '#1c5fb8' },
  indigo: { name: 'Indigo', hex: '#5b5bd6', deep: '#4343b8' },
  slate: { name: 'Grafit', hex: '#475569', deep: '#1e293b' },
  rose: { name: 'Merah', hex: '#e0475b', deep: '#b42d40' },
}

export const SIDEBAR_STYLES = {
  LIGHT: { label: 'Terang' },
  DARK: { label: 'Gelap' },
  PHOTO: { label: 'Foto' },
}

const PREFS_KEY = 'scf_prefs'

export const loadPrefs = () => {
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem(PREFS_KEY)) || {} } catch { /* corrupt prefs: use defaults */ }
  // Older versions stored { bgType: 'CUSTOM_IMAGE', bgValue: dataUrl }: keep that photo
  const legacyImage = saved.bgType === 'CUSTOM_IMAGE' ? saved.bgValue : ''
  const sidebarImage = typeof saved.sidebarImage === 'string' ? saved.sidebarImage : legacyImage || ''
  let sidebar = SIDEBAR_STYLES[saved.sidebar] ? saved.sidebar : (legacyImage ? 'PHOTO' : 'LIGHT')
  if (sidebar === 'PHOTO' && !sidebarImage) sidebar = 'LIGHT'
  return { accent: ACCENTS[saved.accent] ? saved.accent : 'green', sidebar, sidebarImage }
}

/** Points the accent utilities (bg-accent, text-accent-deep...) at the chosen colour. */
export const applyAccent = (key) => {
  const a = ACCENTS[key] || ACCENTS.green
  const root = document.documentElement.style
  root.setProperty('--color-accent', a.hex)
  root.setProperty('--color-accent-deep', a.deep)
}

export const savePrefs = (prefs) => {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  applyAccent(prefs.accent)
  window.dispatchEvent(new Event('scf-prefs'))
}

/** Inline style for the sidebar panel, or null for the light one. */
export const sidebarStyle = (prefs) => {
  if (prefs.sidebar === 'DARK') return { background: '#0f172a' }
  if (prefs.sidebar === 'PHOTO' && prefs.sidebarImage) {
    return { background: `linear-gradient(rgba(15,23,42,0.6), rgba(15,23,42,0.72)), center / cover no-repeat url("${prefs.sidebarImage}")` }
  }
  return null
}
