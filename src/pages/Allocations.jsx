import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, Plus, Split } from 'lucide-react'
import { allocationAPI, userAPI, walletAPI } from '../services/api'
import { getUser, setUser } from '../lib/session'
import { formatRp, getErrorMessage } from '../lib/format'
import { walletIcon } from '../lib/icons'
import { OTHER, seriesAt } from '../lib/theme'
import { Alert, Badge, Button, Card, CardTitle, EmptyState, Field, IconTile, Input, Loading, Modal, PageHeader, Segmented, Select } from '../components/ui'

/**
 * Mirrors AllocationEngineService: fixed-amount rules run first, then percentage rules,
 * each in `urutan` order. A percentage is taken from what is left at that moment
 * (rounded down to 2 decimals). A rule that does not fit is skipped whole and becomes
 * a deficit. Whatever remains goes to the main wallet.
 */
function simulate(rules, amount) {
  let left = amount
  const rows = new Map()
  const run = (rule) => {
    const need = rule.fixedNominal != null
      ? Number(rule.fixedNominal)
      : Math.floor(left * Number(rule.persentase)) / 100
    if (left < need) {
      rows.set(rule.ruleId, { need, got: 0, short: need - left })
    } else {
      left -= need
      rows.set(rule.ruleId, { need, got: need, short: 0 })
    }
  }
  rules.filter((r) => r.fixedNominal != null).forEach(run)
  rules.filter((r) => r.fixedNominal == null && r.persentase != null).forEach(run)
  return { rows, left: Math.round(left * 100) / 100 }
}

function RuleRow({ rule, color, result }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <IconTile icon={walletIcon(rule.wallet?.namaWallet || rule.namaPos)} color={color} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{rule.namaPos}</p>
        <p className="truncate text-xs text-ink-soft">
          {rule.fixedNominal != null ? formatRp(rule.fixedNominal) : `${rule.persentase}% dari sisa`} → {rule.wallet?.namaWallet || '-'} · urutan {rule.urutan ?? '-'}
        </p>
      </div>
      {result && (result.short > 0
        ? <Badge className="bg-warn/10 text-warn-deep ring-warn/30">Kurang {formatRp(result.short)}</Badge>
        : <span className="whitespace-nowrap text-sm font-medium tabular-nums text-ink">{formatRp(result.got)}</span>)}
    </li>
  )
}

const emptyForm = (walletId = '', urutan = 1) => ({ namaPos: '', tipe: 'PERSENTASE', persentase: '', fixedNominal: '', walletId, urutan })

export default function Allocations() {
  const { userId } = getUser()
  const [rules, setRules] = useState([])
  const [wallets, setWallets] = useState([])
  const [deficits, setDeficits] = useState([])
  const [defaultWallet, setDefaultWallet] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [simAmount, setSimAmount] = useState('1000000')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [resolvingId, setResolvingId] = useState(null)

  const fetchAll = useCallback(async () => {
    try {
      const [r, w, d, u] = await Promise.all([
        allocationAPI.getRulesByUser(userId), walletAPI.getByUser(userId),
        allocationAPI.getDeficits(userId), userAPI.getById(userId),
      ])
      setRules(r.data)
      setWallets(w.data)
      setDeficits(d.data)
      setUser(u.data)
      setDefaultWallet(u.data.defaultWallet || null)
    } catch (e) {
      setNotice({ tone: 'error', text: getErrorMessage(e) })
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Loads data on mount: fetchAll only sets state after the requests resolve
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchAll() }, [fetchAll])

  const amount = parseFloat(simAmount) || 0
  const sim = useMemo(() => simulate(rules, amount), [rules, amount])

  const openForm = () => {
    const nextOrder = rules.reduce((m, r) => Math.max(m, r.urutan || 0), 0) + 1
    setForm(emptyForm(wallets[0]?.walletId || '', nextOrder))
    setError('')
    setShowForm(true)
  }
  const closeForm = useCallback(() => setShowForm(false), [])

  const handleSave = async (e) => {
    e.preventDefault()
    const isPct = form.tipe === 'PERSENTASE'
    const value = parseFloat(isPct ? form.persentase : form.fixedNominal)
    if (!form.namaPos.trim()) { setError('Nama pos wajib diisi'); return }
    if (!form.walletId) { setError('Pilih dompet tujuan'); return }
    if (!(value > 0)) { setError(isPct ? 'Persentase harus lebih dari 0' : 'Nominal harus lebih dari 0'); return }
    if (isPct && value > 100) { setError('Persentase maksimal 100'); return }
    setSaving(true)
    setError('')
    try {
      await allocationAPI.createRule({
        user: { userId },
        namaPos: form.namaPos.trim(),
        persentase: isPct ? value : null,
        fixedNominal: isPct ? null : value,
        wallet: { walletId: form.walletId },
        urutan: parseInt(form.urutan, 10) || 1,
        isActive: true,
      })
      setShowForm(false)
      setNotice({ tone: 'success', text: `Aturan "${form.namaPos.trim()}" ditambahkan.` })
      fetchAll()
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan aturan'))
    } finally {
      setSaving(false)
    }
  }

  const resolve = async (d) => {
    setResolvingId(d.deficitId)
    try {
      await allocationAPI.resolveDeficit(d.deficitId)
      await fetchAll()
    } catch (e) {
      setNotice({ tone: 'error', text: getErrorMessage(e) })
    } finally {
      setResolvingId(null)
    }
  }

  if (loading) return <Loading />

  // Wallet colours follow the wallet (same order as the Dompet page), not the rule
  const walletColor = (walletId) => {
    const i = wallets.findIndex((w) => w.walletId === walletId)
    return i >= 0 ? seriesAt(i).hex : OTHER.hex
  }
  const ruleRow = (r) => (
    <RuleRow key={r.ruleId} rule={r} color={walletColor(r.wallet?.walletId)} result={amount > 0 ? sim.rows.get(r.ruleId) : null} />
  )
  const fixedRules = rules.filter((r) => r.fixedNominal != null)
  const pctRules = rules.filter((r) => r.fixedNominal == null)

  return (
    <>
      <PageHeader title="Alokasi" subtitle="Aturan untuk membagi setiap pemasukan secara otomatis."
        action={<Button onClick={openForm} disabled={wallets.length === 0}><Plus size={16} aria-hidden="true" />Aturan baru</Button>} />

      {(notice || wallets.length === 0) && (
        <div className="mb-6 flex flex-col gap-2">
          {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
          {wallets.length === 0 && (
            <Alert tone="warning">Buat dompet dulu sebelum membuat aturan. <Link to="/wallets" className="font-medium underline underline-offset-2">Ke halaman Dompet</Link></Alert>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle action={
            <label className="flex items-center gap-2 whitespace-nowrap text-xs text-ink-soft">
              Simulasi pemasukan
              <Input type="number" inputMode="numeric" min="0" value={simAmount} onChange={(e) => setSimAmount(e.target.value)}
                className="h-8 w-36 text-right tabular-nums" />
            </label>
          }>Aturan &amp; simulasi</CardTitle>

          {rules.length > 0 ? (
            <div className="flex flex-col gap-4">
              {fixedRules.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">1 · Nominal tetap</p>
                  <ul className="divide-y divide-line">{fixedRules.map(ruleRow)}</ul>
                </div>
              )}
              {pctRules.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">{fixedRules.length > 0 ? '2' : '1'} · Persentase dari sisa</p>
                  <ul className="divide-y divide-line">{pctRules.map(ruleRow)}</ul>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-4 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-ink">Sisa</p>
                  <p className="text-xs text-ink-soft">
                    {defaultWallet
                      ? <>Masuk ke dompet utama: {defaultWallet.namaWallet}</>
                      : <span className="text-warn-deep">Tidak masuk ke dompet mana pun. <Link to="/wallets" className="font-medium underline underline-offset-2">Pilih dompet utama</Link></span>}
                  </p>
                </div>
                {amount > 0 && <span className="text-sm font-semibold tabular-nums text-ink">{formatRp(sim.left)}</span>}
              </div>
            </div>
          ) : (
            <EmptyState icon={Split} title="Belum ada aturan" text="Contoh: tabungan Rp 500.000 setiap gajian, lalu 20% dari sisanya untuk kebutuhan harian."
              action={wallets.length > 0 && <Button onClick={openForm}><Plus size={16} aria-hidden="true" />Aturan baru</Button>} />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle action={deficits.length > 0 && <Badge className="bg-warn/10 text-warn-deep ring-warn/30">{deficits.length} terbuka</Badge>}>Kekurangan dana</CardTitle>
          {deficits.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {deficits.map((d) => (
                <li key={d.deficitId} className="rounded-lg border border-line p-4">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-ink">{d.rule?.namaPos || 'Aturan'}</p>
                    <Button variant="secondary" size="sm" disabled={resolvingId === d.deficitId} onClick={() => resolve(d)}>Tandai selesai</Button>
                  </div>
                  <dl className="grid grid-cols-3 gap-3 text-xs">
                    <div><dt className="text-ink-soft">Butuh</dt><dd className="font-medium tabular-nums text-ink">{formatRp(d.nominalDibutuhkan)}</dd></div>
                    <div><dt className="text-ink-soft">Tersedia</dt><dd className="font-medium tabular-nums text-ink">{formatRp(d.saldoTersedia)}</dd></div>
                    <div><dt className="text-ink-soft">Kurang</dt><dd className="font-medium tabular-nums text-warn-deep">{formatRp(d.selisih)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CircleCheck} title="Tidak ada kekurangan" text="Semua aturan mendapat dana penuh." />
          )}
        </Card>
      </div>

      <Modal open={showForm} onClose={closeForm} title="Aturan baru">
        <form onSubmit={handleSave} className="flex flex-col gap-4" noValidate>
          <Field label="Nama pos">
            {(id) => <Input id={id} type="text" placeholder="Tabungan, Kost, Kebutuhan harian" autoFocus
              value={form.namaPos} onChange={(e) => setForm({ ...form, namaPos: e.target.value })} />}
          </Field>
          <Segmented label="Jenis aturan" value={form.tipe} onChange={(tipe) => setForm({ ...form, tipe })}
            options={[{ value: 'PERSENTASE', label: 'Persentase' }, { value: 'FIXED', label: 'Nominal tetap' }]} />
          {form.tipe === 'PERSENTASE' ? (
            <Field label="Persentase (%)" hint="Dihitung dari sisa setelah aturan nominal tetap dan aturan persentase sebelumnya.">
              {(id) => <Input id={id} type="number" inputMode="decimal" min="1" max="100" placeholder="20"
                value={form.persentase} onChange={(e) => setForm({ ...form, persentase: e.target.value })} />}
            </Field>
          ) : (
            <Field label="Nominal tetap" hint={parseFloat(form.fixedNominal) > 0 ? `${formatRp(form.fixedNominal)} · diproses sebelum aturan persentase` : 'Diproses sebelum aturan persentase.'}>
              {(id) => <Input id={id} type="number" inputMode="numeric" min="1" placeholder="500000" className="tabular-nums"
                value={form.fixedNominal} onChange={(e) => setForm({ ...form, fixedNominal: e.target.value })} />}
            </Field>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Field label="Dompet tujuan">
                {(id) => (
                  <Select id={id} value={form.walletId} onChange={(e) => setForm({ ...form, walletId: e.target.value })}>
                    {wallets.map((w) => <option key={w.walletId} value={w.walletId}>{w.namaWallet}</option>)}
                  </Select>
                )}
              </Field>
            </div>
            <Field label="Urutan">
              {(id) => <Input id={id} type="number" min="1" value={form.urutan} onChange={(e) => setForm({ ...form, urutan: e.target.value })} />}
            </Field>
          </div>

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
