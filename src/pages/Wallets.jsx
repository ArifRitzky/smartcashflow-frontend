import { useCallback, useEffect, useState } from 'react'
import { Plus, Star, Trash2, Wallet } from 'lucide-react'
import { userAPI, walletAPI } from '../services/api'
import { getUser, setUser } from '../lib/session'
import { formatRp, getErrorMessage } from '../lib/format'
import { walletIcon } from '../lib/icons'
import { seriesAt } from '../lib/theme'
import { Alert, Badge, Button, Card, EmptyState, Field, IconTile, Input, Loading, Modal, PageHeader, ProgressBar, Select, Stat } from '../components/ui'

const emptyForm = (makeDefault) => ({ namaWallet: '', saldo: '', currency: 'IDR', makeDefault })

export default function Wallets() {
  const { userId } = getUser()
  const [wallets, setWallets] = useState([])
  const [defaultId, setDefaultId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null) // { tone, text }
  const [busyId, setBusyId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm(false))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchAll = useCallback(async () => {
    try {
      const [w, u] = await Promise.all([walletAPI.getByUser(userId), userAPI.getById(userId)])
      setWallets(w.data)
      setUser(u.data)
      setDefaultId(u.data.defaultWallet?.walletId || null)
    } catch (e) {
      setNotice({ tone: 'error', text: getErrorMessage(e) })
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Loads data on mount: fetchAll only sets state after the requests resolve
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchAll() }, [fetchAll])

  const hasActiveDefault = wallets.some((w) => w.walletId === defaultId)

  const openForm = () => {
    setForm(emptyForm(!hasActiveDefault))
    setError('')
    setShowForm(true)
  }
  const closeForm = useCallback(() => setShowForm(false), [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.namaWallet.trim()) { setError('Nama dompet wajib diisi'); return }
    setSaving(true)
    setError('')
    try {
      const res = await walletAPI.create({
        user: { userId },
        namaWallet: form.namaWallet.trim(),
        saldo: parseFloat(form.saldo) || 0,
        currency: form.currency,
        isActive: true,
      })
      // The wallet exists from here on: close the form even if the next call fails, so it is not created twice
      setShowForm(false)
      let notice = { tone: 'success', text: `Dompet ${res.data.namaWallet} dibuat.` }
      if (form.makeDefault) {
        try {
          await userAPI.setDefaultWallet(userId, res.data.walletId)
        } catch (err) {
          notice = { tone: 'warning', text: `Dompet ${res.data.namaWallet} dibuat, tapi gagal dijadikan dompet utama (${getErrorMessage(err)}). Coba lagi dari kartunya.` }
        }
      }
      setNotice(notice)
      fetchAll()
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan, periksa isian'))
    } finally {
      setSaving(false)
    }
  }

  const makeDefault = async (w) => {
    setBusyId(w.walletId)
    try {
      await userAPI.setDefaultWallet(userId, w.walletId)
      setNotice({ tone: 'success', text: `${w.namaWallet} sekarang dompet utama.` })
      await fetchAll()
    } catch (e) {
      setNotice({ tone: 'error', text: getErrorMessage(e) })
    } finally {
      setBusyId(null)
    }
  }

  const deactivate = async (w) => {
    const extra = w.walletId === defaultId ? '\n\nIni dompet utamamu. Pilih dompet utama baru setelahnya.' : ''
    if (!window.confirm(`Nonaktifkan dompet "${w.namaWallet}"?${extra}`)) return
    setBusyId(w.walletId)
    try {
      await walletAPI.deactivate(w.walletId)
      setNotice({ tone: 'info', text: `${w.namaWallet} dinonaktifkan.` })
      await fetchAll()
    } catch (e) {
      setNotice({ tone: 'error', text: getErrorMessage(e) })
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <Loading />

  const total = wallets.reduce((s, w) => s + (Number(w.saldo) || 0), 0)

  return (
    <>
      <PageHeader title="Dompet" subtitle={`${wallets.length} dompet aktif`}
        action={<Button onClick={openForm}><Plus size={16} aria-hidden="true" />Dompet baru</Button>} />

      {(notice || (wallets.length > 0 && !hasActiveDefault)) && (
        <div className="mb-6 flex flex-col gap-2">
          {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
          {wallets.length > 0 && !hasActiveDefault && (
            <Alert tone="warning">Pilih satu dompet utama. Sisa pemasukan setelah alokasi masuk ke sana; tanpa dompet utama, sisanya tidak tercatat di dompet mana pun.</Alert>
          )}
        </div>
      )}

      <div className="mb-6 max-w-xs"><Stat label="Total saldo" value={formatRp(total)} hint="Semua dompet aktif" /></div>

      {wallets.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {wallets.map((w, i) => {
            const color = seriesAt(i).hex
            const isDefault = w.walletId === defaultId
            const share = total > 0 ? ((Number(w.saldo) || 0) / total) * 100 : 0
            return (
              <Card key={w.walletId} className={`flex flex-col ${isDefault ? 'border-accent/50' : ''}`}>
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <IconTile icon={walletIcon(w.namaWallet)} color={color} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{w.namaWallet}</p>
                      <p className="text-xs text-ink-soft">{w.currency}</p>
                    </div>
                  </div>
                  {isDefault && <Badge className="bg-accent/10 text-accent-deep ring-accent/20"><Star size={12} aria-hidden="true" />Utama</Badge>}
                </div>
                <p className="text-2xl font-semibold tracking-tight tabular-nums text-ink">{formatRp(w.saldo)}</p>
                <div className="mt-3"><ProgressBar value={share} color={color} label={`Porsi ${w.namaWallet}`} /></div>
                <p className="mt-1.5 text-xs text-ink-soft">{share.toFixed(1)}% dari total</p>
                <div className="mt-4 flex gap-2 border-t border-line pt-4">
                  {!isDefault && (
                    <Button variant="secondary" size="sm" disabled={busyId === w.walletId} onClick={() => makeDefault(w)}>
                      <Star size={14} aria-hidden="true" />Jadikan utama
                    </Button>
                  )}
                  <Button variant="danger" size="sm" className="ml-auto" disabled={busyId === w.walletId} onClick={() => deactivate(w)}>
                    <Trash2 size={14} aria-hidden="true" />Nonaktifkan
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={Wallet} title="Belum ada dompet" text="Tambahkan rekening bank, e-wallet, atau uang tunai."
          action={<Button onClick={openForm}><Plus size={16} aria-hidden="true" />Dompet baru</Button>} />
      )}

      <Modal open={showForm} onClose={closeForm} title="Dompet baru">
        <form onSubmit={handleSave} className="flex flex-col gap-4" noValidate>
          <Field label="Nama dompet">
            {(id) => <Input id={id} type="text" placeholder="Bank Jago, GoPay, Tunai" autoFocus
              value={form.namaWallet} onChange={(e) => setForm({ ...form, namaWallet: e.target.value })} />}
          </Field>
          <Field label="Saldo awal" optional hint={parseFloat(form.saldo) > 0 ? formatRp(form.saldo) : undefined}>
            {(id) => <Input id={id} type="number" inputMode="numeric" min="0" placeholder="0" className="tabular-nums"
              value={form.saldo} onChange={(e) => setForm({ ...form, saldo: e.target.value })} />}
          </Field>
          <Field label="Mata uang">
            {(id) => (
              <Select id={id} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                <option value="IDR">IDR · Rupiah</option>
                <option value="USD">USD · Dollar AS</option>
                <option value="SGD">SGD · Dollar Singapura</option>
              </Select>
            )}
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--color-accent-deep)]" checked={form.makeDefault}
              onChange={(e) => setForm({ ...form, makeDefault: e.target.checked })} />
            <span>
              <span className="font-medium text-ink">Jadikan dompet utama</span>
              <span className="block text-ink-soft">Sisa pemasukan setelah alokasi masuk ke dompet ini.</span>
            </span>
          </label>

          {error && <Alert>{error}</Alert>}

          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={closeForm}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
