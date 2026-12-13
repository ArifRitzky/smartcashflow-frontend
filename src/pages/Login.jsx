import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Split, Wallet } from 'lucide-react'
import { userAPI } from '../services/api'
import { setUser } from '../lib/session'
import { getErrorMessage } from '../lib/format'
import { Alert, Button, Field, Input } from '../components/ui'
import { Logo, LogoMark } from '../components/Logo'

const FEATURES = [
  { icon: Split, title: 'Alokasi otomatis', text: 'Setiap pemasukan langsung dibagi ke pos yang kamu tentukan.' },
  { icon: Wallet, title: 'Banyak dompet', text: 'Rekening bank, e-wallet, dan tunai dalam satu ringkasan.' },
  { icon: FileText, title: 'Laporan bulanan', text: 'Rekap transaksi dan saldo, siap diunduh sebagai PDF.' },
]

export default function Login() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ email: '', nama: '' })
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!form.email.trim() || !form.nama.trim()) {
      setError('Nama dan email wajib diisi')
      return
    }
    setLoading(true)
    setError('')
    try {
      let user
      try {
        const res = await userAPI.getByEmail(form.email.trim())
        user = res.data
      } catch (lookupErr) {
        // Only create a new user when the email is really unknown (404), not when the server is down
        if (lookupErr.response?.status !== 404) throw lookupErr
        const res = await userAPI.create({
          email: form.email.trim(),
          nama: form.nama.trim(),
          googleId: `google_${Date.now()}`,
          phoneNumber: '',
        })
        user = res.data
      }
      setUser(user)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <section className="hidden flex-1 flex-col justify-between border-r border-line bg-white p-12 lg:flex">
        <Logo />
        <div className="max-w-md">
          <LogoMark size={56} className="mb-8 shadow-lg" />
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-ink">Kelola arus kas dengan tenang.</h1>
          <p className="mt-4 text-ink-soft">Catat pemasukan dan pengeluaran, lalu biarkan aturan alokasimu membagi dana secara otomatis.</p>
          <ul className="mt-10 flex flex-col gap-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent-deep">
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="text-sm text-ink-soft">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-soft">© SmartCashFlow</p>
      </section>

      <section className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm animate-in">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Masuk</h2>
          <p className="mt-1 text-sm text-ink-soft">Masukkan nama dan email. Akun baru dibuat otomatis jika email belum terdaftar.</p>

          <form onSubmit={handleLogin} className="mt-8 flex flex-col gap-4" noValidate>
            <Field label="Nama">
              {(id) => <Input id={id} type="text" autoComplete="name" placeholder="Nama lengkap"
                value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} />}
            </Field>
            <Field label="Email">
              {(id) => <Input id={id} type="email" autoComplete="email" placeholder="nama@email.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
            </Field>

            {error && <Alert>{error}</Alert>}

            <Button type="submit" size="lg" disabled={loading} className="mt-2 w-full">
              {loading ? 'Memproses...' : 'Masuk'}
            </Button>
          </form>

          <p className="mt-6 text-xs text-ink-soft">Versi demo: belum ada password. Jangan masukkan data keuangan sungguhan.</p>
        </div>
      </section>
    </div>
  )
}
