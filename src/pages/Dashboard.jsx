import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownLeft, ArrowUpRight, ChartArea, Plus, ReceiptText, Wallet } from 'lucide-react'
import { allocationAPI, transactionAPI, userAPI, walletAPI } from '../services/api'
import { getUser, setUser } from '../lib/session'
import { byDateDesc, formatDate, formatRp, getErrorMessage } from '../lib/format'
import { FLOW, MAX_SERIES, OTHER, seriesAt } from '../lib/theme'
import { Alert, ButtonLink, Card, CardTitle, EmptyState, IconTile, Loading, PageHeader, Stat } from '../components/ui'

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 })
const AXIS = { fontSize: 12, fill: '#5b6474' }

function FlowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-ink">{formatDate(label)}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-ink">
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-ink-soft">{p.name}</span>
          <span className="ml-auto pl-3 font-semibold tabular-nums">{formatRp(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

function CashFlowChart({ transactions }) {
  const data = useMemo(() => {
    const byDate = new Map()
    for (const t of transactions) {
      if (!t.tanggal) continue // undated (older) transactions cannot be placed on the time axis
      const row = byDate.get(t.tanggal) || { tgl: t.tanggal, pemasukan: 0, pengeluaran: 0 }
      if (t.tipe === 'INCOME') row.pemasukan += Number(t.nominal) || 0
      else row.pengeluaran += Number(t.nominal) || 0
      byDate.set(t.tanggal, row)
    }
    return [...byDate.values()].sort((a, b) => String(a.tgl).localeCompare(String(b.tgl)))
  }, [transactions])

  if (data.length === 0) return <EmptyState icon={ChartArea} title="Belum ada data" text="Grafik arus kas muncul setelah ada transaksi." />

  const series = [
    { key: 'pemasukan', name: 'Pemasukan', color: FLOW.income.hex },
    { key: 'pengeluaran', name: 'Pengeluaran', color: FLOW.expense.hex },
  ]

  return (
    <div>
      <ul className="mb-3 flex gap-5 text-xs text-ink-soft" aria-label="Legenda">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}
          </li>
        ))}
      </ul>
      <div className="h-64" role="img" aria-label={`Grafik arus kas, ${data.length} tanggal`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="#e6e8ec" />
            <XAxis dataKey="tgl" tickFormatter={(v) => formatDate(v).replace(/ \d{4}$/, '')} tick={AXIS}
              axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis tickFormatter={(v) => compact.format(v)} tick={AXIS} axisLine={false} tickLine={false} width={56} />
            <Tooltip content={<FlowTooltip />} cursor={{ stroke: '#0f172a', strokeOpacity: 0.15 }} />
            {series.map((s) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2}
                fill={`url(#fill-${s.key})`} dot={data.length < 15 ? { r: 4, strokeWidth: 2, fill: '#fff' } : false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

/** Thin segmented bar of wallet balances; the rows below carry names and figures. */
function WalletSplit({ wallets, total }) {
  const coloured = wallets.map((w, i) => ({ ...w, color: seriesAt(i).hex })).filter((w) => (Number(w.saldo) || 0) > 0)
  const otherSum = coloured.slice(MAX_SERIES).reduce((s, w) => s + Number(w.saldo), 0)
  const segments = [
    ...coloured.filter((w) => w.color !== OTHER.hex).map((w) => ({ key: w.walletId, value: Number(w.saldo), color: w.color, name: w.namaWallet })),
    ...(otherSum > 0 ? [{ key: 'other', value: otherSum, color: OTHER.hex, name: 'Lainnya' }] : []),
  ]

  return (
    <div>
      {total > 0 && (
        <div className="mb-4 flex h-2 gap-0.5 overflow-hidden rounded-full" role="img"
          aria-label={`Pembagian saldo: ${segments.map((s) => `${s.name} ${Math.round((s.value / total) * 100)}%`).join(', ')}`}>
          {segments.map((s) => <div key={s.key} className="h-full" style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />)}
        </div>
      )}
      <ul className="divide-y divide-line">
        {wallets.map((w, i) => {
          const share = total > 0 ? Math.round(((Number(w.saldo) || 0) / total) * 100) : 0
          return (
            <li key={w.walletId} className="flex items-center gap-3 py-2.5">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: seriesAt(i).hex }} />
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{w.namaWallet}</span>
              <span className="text-xs tabular-nums text-ink-soft">{share}%</span>
              <span className="w-28 text-right text-sm font-medium tabular-nums text-ink">{formatRp(w.saldo)}</span>
            </li>
          )
        })}
      </ul>
      {wallets.length > MAX_SERIES && <p className="mt-2 text-xs text-ink-soft">Dompet ke-{MAX_SERIES + 1} dan seterusnya digabung sebagai “Lainnya” di batang.</p>}
    </div>
  )
}

export default function Dashboard() {
  const { userId } = getUser()
  const [user, setUserState] = useState(getUser)
  const [wallets, setWallets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [deficits, setDeficits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAll = useCallback(async () => {
    try {
      const [u, w, t, d] = await Promise.all([
        userAPI.getById(userId), walletAPI.getByUser(userId),
        transactionAPI.getByUser(userId), allocationAPI.getDeficits(userId),
      ])
      setUser(u.data)
      setUserState(u.data)
      setWallets(w.data)
      setTransactions(t.data)
      setDeficits(d.data)
      setError('')
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Loads data on mount: fetchAll only sets state after the requests resolve
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { fetchAll() }, [fetchAll])

  if (loading) return <Loading />

  const totalSaldo = wallets.reduce((s, w) => s + (Number(w.saldo) || 0), 0)
  const sum = (list) => list.reduce((s, t) => s + (Number(t.nominal) || 0), 0)
  const incomes = transactions.filter((t) => t.tipe === 'INCOME')
  const expenses = transactions.filter((t) => t.tipe === 'EXPENSE')
  const recent = [...transactions]
    .sort(byDateDesc)
    .slice(0, 6)

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Halo, ${user?.nama || ''}. Ini ringkasan keuanganmu.`}
        action={<ButtonLink to="/transactions"><Plus size={16} aria-hidden="true" />Catat transaksi</ButtonLink>} />

      {(error || (wallets.length > 0 && !user?.defaultWallet) || deficits.length > 0) && (
        <div className="mb-6 flex flex-col gap-2">
          {error && <Alert>{error}</Alert>}
          {wallets.length > 0 && !user?.defaultWallet && (
            <Alert tone="warning">
              Belum ada dompet utama, jadi sisa pemasukan setelah alokasi tidak masuk ke dompet mana pun.{' '}
              <Link to="/wallets" className="font-medium underline underline-offset-2">Pilih dompet utama</Link>
            </Alert>
          )}
          {deficits.length > 0 && (
            <Alert tone="warning">
              {deficits.length} alokasi kekurangan dana. <Link to="/allocations" className="font-medium underline underline-offset-2">Lihat detail</Link>
            </Alert>
          )}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Total saldo" value={formatRp(totalSaldo)} hint={`${wallets.length} dompet aktif`} />
        <Stat label="Pemasukan" value={formatRp(sum(incomes))} hint={`${incomes.length} transaksi`} valueClass={FLOW.income.text} />
        <Stat label="Pengeluaran" value={formatRp(sum(expenses))} hint={`${expenses.length} transaksi`} valueClass={FLOW.expense.text} />
        <Stat label="Selisih" value={formatRp(sum(incomes) - sum(expenses))} hint="Pemasukan dikurangi pengeluaran" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle>Arus kas</CardTitle>
          <CashFlowChart transactions={transactions} />
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle action={<Link to="/wallets" className="text-xs font-medium text-accent-deep hover:underline">Kelola</Link>}>Saldo per dompet</CardTitle>
          {wallets.length > 0
            ? <WalletSplit wallets={wallets} total={totalSaldo} />
            : <EmptyState icon={Wallet} title="Belum ada dompet" action={<Link to="/wallets" className="text-sm font-medium text-accent-deep">Buat dompet</Link>} />}
        </Card>

        <Card className="lg:col-span-5">
          <CardTitle action={<Link to="/transactions" className="text-xs font-medium text-accent-deep hover:underline">Lihat semua</Link>}>Transaksi terbaru</CardTitle>
          {recent.length > 0 ? (
            <ul className="divide-y divide-line">
              {recent.map((t) => {
                const income = t.tipe === 'INCOME'
                return (
                  <li key={t.transactionId} className="flex items-center gap-3 py-3">
                    <IconTile icon={income ? ArrowDownLeft : ArrowUpRight} size="sm" color={income ? FLOW.income.hex : FLOW.expense.hex} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{t.keterangan || (income ? 'Pemasukan' : 'Pengeluaran')}</p>
                      <p className="text-xs text-ink-soft">{[t.tanggal && formatDate(t.tanggal), !income && t.wallet?.namaWallet].filter(Boolean).join(' · ') || (income ? 'Dibagi lewat alokasi' : '')}</p>
                    </div>
                    <span className={`text-sm font-medium tabular-nums ${income ? FLOW.income.text : 'text-ink'}`}>
                      {income ? '+' : '−'}{formatRp(t.nominal)}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={ReceiptText} title="Belum ada transaksi" text="Catat pemasukan atau pengeluaran pertamamu." />
          )}
        </Card>
      </div>
    </>
  )
}
