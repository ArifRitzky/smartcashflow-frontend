import { useEffect, useState } from 'react'
import { Check, ImageUp, RotateCcw } from 'lucide-react'
import { Sidebar } from '../components/Layout'
import { Alert, Button, Card, CardTitle, PageHeader } from '../components/ui'
import { cx } from '../lib/cx'
import { ACCENTS, applyAccent, loadPrefs, savePrefs, sidebarStyle, SIDEBAR_STYLES } from '../lib/theme'

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024 // the photo is kept in localStorage, which holds ~5 MB
const DEFAULTS = { accent: 'green', sidebar: 'LIGHT', sidebarImage: '' }

export default function Settings() {
  const [prefs, setPrefs] = useState(loadPrefs)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  // Leaving without saving drops the live accent preview
  useEffect(() => () => applyAccent(loadPrefs().accent), [])

  const update = (patch) => {
    setPrefs((p) => ({ ...p, ...patch }))
    setSaved(false)
    if (patch.accent) applyAccent(patch.accent)
  }

  const handleImage = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('File harus berupa gambar'); return }
    if (file.size > MAX_IMAGE_BYTES) { setError('Ukuran foto maksimal 1,5 MB'); return }
    const reader = new FileReader()
    reader.onload = (ev) => { setError(''); update({ sidebar: 'PHOTO', sidebarImage: ev.target.result }) }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    try {
      savePrefs(prefs)
      setSaved(true)
      setError('')
    } catch {
      setError('Gagal menyimpan: penyimpanan browser penuh. Coba foto yang lebih kecil.')
    }
  }

  const reset = () => {
    setPrefs(DEFAULTS)
    applyAccent(DEFAULTS.accent)
    setSaved(false)
  }

  return (
    <>
      <PageHeader title="Pengaturan" subtitle="Tampilan aplikasi. Disimpan di browser ini." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Warna aksen</CardTitle>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Warna aksen">
              {Object.entries(ACCENTS).map(([key, a]) => {
                const active = prefs.accent === key
                return (
                  <button key={key} type="button" role="radio" aria-checked={active} onClick={() => update({ accent: key })}
                    className={cx('flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition',
                      active ? 'border-ink text-ink' : 'border-line text-ink-soft hover:border-ink/30')}>
                    <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: a.hex }}>
                      {active && <Check size={11} strokeWidth={3} />}
                    </span>
                    {a.name}
                  </button>
                )
              })}
            </div>
          </Card>

          <Card>
            <CardTitle>Sidebar</CardTitle>
            <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Gaya sidebar">
              {Object.entries(SIDEBAR_STYLES).filter(([k]) => k !== 'PHOTO' || prefs.sidebarImage).map(([key, s]) => {
                const active = prefs.sidebar === key
                return (
                  <button key={key} type="button" role="radio" aria-checked={active} onClick={() => update({ sidebar: key })}
                    className="flex flex-col gap-1.5 text-left text-xs text-ink-soft">
                    <span aria-hidden="true" className={cx('h-14 w-full rounded-lg border transition', active ? 'border-ink ring-1 ring-ink' : 'border-line')}
                      style={sidebarStyle({ ...prefs, sidebar: key }) || { background: '#fff' }} />
                    <span className={active ? 'font-medium text-ink' : undefined}>{s.label}</span>
                  </button>
                )
              })}
            </div>
            <label className="mt-4 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm text-ink-soft transition hover:border-ink/30 hover:text-ink">
              <ImageUp size={16} aria-hidden="true" />{prefs.sidebarImage ? 'Ganti foto' : 'Gunakan foto'}
              <input type="file" accept="image/*" className="sr-only" onChange={handleImage} />
            </label>
            <p className="mt-2 text-xs text-ink-soft">Maksimal 1,5 MB. Foto hanya disimpan di browser ini.</p>
          </Card>

          {error && <Alert>{error}</Alert>}
          {saved && <Alert tone="success">Pengaturan disimpan.</Alert>}

          <div className="flex gap-2">
            <Button onClick={handleSave}>Simpan</Button>
            <Button variant="ghost" onClick={reset}><RotateCcw size={15} aria-hidden="true" />Kembalikan default</Button>
          </div>
        </div>

        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-soft">Pratinjau</p>
          <div className="flex gap-4 rounded-xl border border-line bg-canvas p-4">
            <Sidebar prefs={prefs} preview />
            <div className="hidden flex-1 flex-col gap-3 sm:flex">
              <div className="rounded-lg border border-line bg-white p-4">
                <p className="text-xs text-ink-soft">Total saldo</p>
                <p className="text-lg font-semibold tabular-nums text-ink">Rp 2.500.000</p>
              </div>
              <div className="flex h-10 items-center justify-center rounded-lg bg-accent-deep text-sm font-medium text-white">Tombol utama</div>
              <div className="flex h-10 items-center justify-center rounded-lg border border-line bg-white text-sm font-medium text-accent-deep">Tautan</div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
