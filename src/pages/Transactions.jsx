import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Plus, ReceiptText, Search, Split } from 'lucide-react'
import { allocationAPI, transactionAPI, userAPI, walletAPI } from '../services/api'
import { getUser, setUser } from '../lib/session'
import { byDateDesc, formatDate, formatRp, getErrorMessage, todayIso } from '../lib/format'
import { FLOW } from '../lib/theme'
import { Alert, Button, Card, EmptyState, Field, IconTile, Input, Loading, Modal, PageHeader, Segmented, Select, Stat } from '../components/ui'

const emptyForm = (walletId = '') => ({ tipe: 'EXPENSE', nominal: '', walletId, tanggal: todayIso(), keterangan: '' })

const FILTERS = [
  { value: 'SEMUA', label: 'Semua' },
  { value: 'INCOME', label: 'Pemasukan' },
  { value: 'EXPENSE', label: 'Pengeluaran' },
]

function IncomePreview({ rules, defaultWallet, hasWallets }) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-4 text-sm">
      <p className="mb-2 flex items-center gap-2 font-medium text-ink"><Split size={15} aria-hidden="true" />Dibagi otomatis oleh aturan alokasi</p>
      {rules.length > 0 ? (
        <ul className="mb-2 flex flex-col gap-1 text-ink-soft">
          {rules.map((r) => (
            <li key={r.ruleId} className="flex justify-between gap-3">
              <span className="truncate">{r.namaPos}{r.wallet?.namaWallet ? ` → ${r.wallet.namaWallet}` : ''}</span>
              <span className="shrink-0 tabular-nums">{r.fixedNominal != null ? formatRp(r.fixedNominal) : `${r.persentase}% dari sisa`}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-ink-soft">Belum ada aturan alokasi, jadi seluruh nominal dianggap sisa.</p>
      )}
      {defaultWallet ? (
        <p className="text-ink-soft">Sisa masuk ke dompet utama: <span className="font-medium text-ink">{defaultWallet.namaWallet}</span></p>
      ) : (
        <p className="text-warn-deep">
          Belum ada dompet utama, jadi sisa tidak masuk ke dompet mana pun.{' '}
          <Link to="/wallets" className="font-medium underline underline-offset-2">{hasWallets ? 'Pilih dompet utama' : 'Buat dompet'}</Link>
        </p>
      )}
    </div>
  )
}

export default function Transactions() {
  const { userId } = getUser()
  const [transactions, setTransactions] = useState([])
  const [wallets, setWallets] = useState([])
  const [rules, setRules] = useState([])
  const [defaultWallet, setDefaultWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('SEMUA')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchAll = useCallback(async () => {
    try {
      const [t, w, r, u] = await Promise.all([
        transactionAPI.getByUser(userId), walletAPI.getByUser(userId),
        allocationAPI.getRulesByUser(userId), userAPI.getById(userId),
      ])
      setTransactions(t.data)
      setWallets(w.data)
      setRules(r.data)
      setUser(u.data)
      setDefaultWallet(u.data.defaultWallet || null)
      setLoadError('')
    } catch (e) {
      setLoadError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Loads data on mount: fetchAll only sets state after the requests resolve
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchAll() }, [fetchAll])

  const openForm = () => {
    // Pre-select the main wallet for expenses, else the first one
    const activeDefault = wallets.find((w) => w.walletId === defaultWallet?.walletId)
    setForm(emptyForm(activeDefault?.walletId || wallets[0]?.walletId || ''))
    setError('')
    setShowForm(true)
  }
  const closeForm = useCallback(() => setShowForm(false), [])

  const isIncome = form.tipe === 'INCOME'
  const nominal = parseFloat(form.nominal)
  const selectedWallet = wallets.find((w) => w.walletId === form.walletId)
  const overBalance = !isIncome && selectedWallet && nominal > (Number(selectedWallet.saldo) || 0)

  const handleSave = async (e) => {
    e.preventDefault()
    if (!(nominal > 0)) { setError('Nominal harus lebih dari 0'); return }
    if (!isIncome && !form.walletId) { setError('Pilih dompet untuk pengeluaran ini'); return }
    setSaving(true)
    setError('')
    try {
      await transactionAPI.create({
        user: { userId },
        // Income is split by the allocation rules, so it is not tied to one wallet
        ...(isIncome ? {} : { wallet: { walletId: form.walletId } }),
        nominal,
        tipe: form.tipe,
        tanggal: form.tanggal,
        keterangan: form.keterangan.trim(),
        ocrStatus: 'NONE',
      })
      setShowForm(false)
      fetchAll()
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan, periksa isian'))
    } finally {
      setSaving(false)
    }
  }

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = transactions
      .filter((t) => filter === 'SEMUA' || t.tipe === filter)
      .filter((t) => !q || (t.keterangan || '').toLowerCase().includes(q))
      .sort(byDateDesc)
    const map = new Map()
    for (const t of list) map.set(t.tanggal, [...(map.get(t.tanggal) || []), t])
    return [...map.entries()]
  }, [transactions, filter, query])

  if (loading) return <Loading />

  const sum = (list) => list.reduce((s, t) => s + (Number(t.nominal) || 0), 0)
  const incomes = transactions.filter((t) => t.tipe === 'INCOME')
  const expenses = transactions.filter((t) => t.tipe === 'EXPENSE')

  return (
    <>
      <PageHeader title="Transaksi" subtitle={`${transactions.length} transaksi tercatat`}
        action={<Button onClick={openForm}><Plus size={16} aria-hidden="true" />Catat transaksi</Button>} />

      {loadError && <div className="mb-4"><Alert>{loadError}</Alert></div>}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Pemasukan" value={formatRp(sum(incomes))} hint={`${incomes.length} transaksi`} valueClass={FLOW.income.text} />
        <Stat label="Pengeluaran" value={formatRp(sum(expenses))} hint={`${expenses.length} transaksi`} valueClass={FLOW.expense.text} />
        <Stat label="Selisih" value={formatRp(sum(incomes) - sum(expenses))} hint="Pemasukan dikurangi pengeluaran" />
      </div>

      <Card flush className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="sm:w-80"><Segmented label="Filter tipe" value={filter} onChange={setFilter} options={FILTERS} /></div>
          <div className="relative sm:w-64">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <Input type="search" placeholder="Cari keterangan" value={query} onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari keterangan" className="pl-9" />
          </div>
        </div>

        {groups.length > 0 ? (
          groups.map(([tanggal, items]) => (
            <section key={tanggal} aria-label={formatDate(tanggal)}>
              <p className="bg-canvas px-5 py-2 text-xs font-medium text-ink-soft">{formatDate(tanggal)}</p>
              <ul className="divide-y divide-line">
                {items.map((t) => {
                  const income = t.tipe === 'INCOME'
                  return (
                    <li key={t.transactionId} className="flex items-center gap-3 px-5 py-3">
                      <IconTile icon={income ? ArrowDownLeft : ArrowUpRight} size="sm" color={income ? FLOW.income.hex : FLOW.expense.hex} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{t.keterangan || (income ? 'Pemasukan' : 'Pengeluaran')}</p>
                        <p className="text-xs text-ink-soft">{income ? 'Dibagi lewat alokasi' : t.wallet?.namaWallet || '-'}</p>
                      </div>
                      <span className={`whitespace-nowrap text-sm font-medium tabular-nums ${income ? FLOW.income.text : 'text-ink'}`}>
                        {income ? '+' : '−'}{formatRp(t.nominal)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        ) : (
          <div className="p-5">
            {transactions.length > 0
              ? <EmptyState icon={Search} title="Tidak ada yang cocok" text="Coba ganti filter atau kata kunci." />
              : <EmptyState icon={ReceiptText} title="Belum ada transaksi" text="Catat pemasukan atau pengeluaran pertamamu."
                  action={<Button onClick={openForm}><Plus size={16} aria-hidden="true" />Catat transaksi</Button>} />}
          </div>
        )}
      </Card>

      <Modal open={showForm} onClose={closeForm} title="Catat transaksi">
        <form onSubmit={handleSave} className="flex flex-col gap-4" noValidate>
          <Segmented label="Tipe transaksi" value={form.tipe} onChange={(tipe) => setForm({ ...form, tipe })}
            options={[{ value: 'INCOME', label: 'Pemasukan' }, { value: 'EXPENSE', label: 'Pengeluaran' }]} />

          <Field label="Nominal" hint={nominal > 0 ? formatRp(nominal) : undefined}>
            {(id) => <Input id={id} type="number" inputMode="numeric" min="1" placeholder="0" autoFocus
              value={form.nominal} onChange={(e) => setForm({ ...form, nominal: e.target.value })} className="tabular-nums" />}
          </Field>

          {isIncome ? (
            <IncomePreview rules={rules} defaultWallet={defaultWallet} hasWallets={wallets.length > 0} />
          ) : wallets.length > 0 ? (
            <Field label="Dompet">
              {(id) => (
                <Select id={id} value={form.walletId} onChange={(e) => setForm({ ...form, walletId: e.target.value })}>
                  {wallets.map((w) => <option key={w.walletId} value={w.walletId}>{w.namaWallet} · {formatRp(w.saldo)}</option>)}
                </Select>
              )}
            </Field>
          ) : (
            <Alert tone="warning">Belum ada dompet. <Link to="/wallets" className="font-medium underline underline-offset-2">Buat dompet</Link></Alert>
          )}
          {overBalance && <Alert tone="warning">Saldo {selectedWallet.namaWallet} hanya {formatRp(selectedWallet.saldo)}. Pengeluaran ini akan ditolak.</Alert>}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal">
              {(id) => <Input id={id} type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} />}
            </Field>
            <Field label="Keterangan" optional>
              {(id) => <Input id={id} type="text" placeholder={isIncome ? 'Gaji' : 'Makan siang'}
                value={form.keterangan} onChange={(e) => setForm({ ...form, keterangan: e.target.value })} />}
            </Field>
          </div>

          {error && <Alert>{error}</Alert>}

          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={closeForm}>Batal</Button>
            <Button type="submit" disabled={saving || (!isIncome && wallets.length === 0)}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
