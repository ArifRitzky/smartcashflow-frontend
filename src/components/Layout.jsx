import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, LayoutDashboard, LogOut, Settings, Split, Wallet } from 'lucide-react'
import { clearUser, getUser } from '../lib/session'
import { loadPrefs, sidebarStyle } from '../lib/theme'
import { cx } from '../lib/cx'

const MENU = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Transaksi', icon: ArrowLeftRight, path: '/transactions' },
  { label: 'Dompet', icon: Wallet, path: '/wallets' },
  { label: 'Alokasi', icon: Split, path: '/allocations' },
  { label: 'Pengaturan', icon: Settings, path: '/settings' },
]

function usePrefs() {
  const [prefs, setPrefs] = useState(loadPrefs)
  useEffect(() => {
    const refresh = () => setPrefs(loadPrefs())
    window.addEventListener('scf-prefs', refresh)
    return () => window.removeEventListener('scf-prefs', refresh)
  }, [])
  return prefs
}

export function Logo({ dark }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-deep text-sm font-bold text-white">S</span>
      <span className={cx('text-sm font-semibold tracking-tight', dark ? 'text-white' : 'text-ink')}>SmartCashFlow</span>
    </div>
  )
}

/** Desktop sidebar. With `preview` it renders as a static, non-interactive sample (Settings). */
export function Sidebar({ prefs, preview = false }) {
  const navigate = useNavigate()
  const user = getUser()
  const style = sidebarStyle(prefs)
  const dark = Boolean(style)

  const logout = () => {
    clearUser()
    navigate('/login', { replace: true })
  }

  return (
    <aside style={style || undefined} aria-hidden={preview || undefined} inert={preview || undefined}
      className={cx(
        'flex w-60 shrink-0 flex-col p-4',
        preview ? 'pointer-events-none h-[26rem] select-none rounded-xl border border-line' : 'sticky top-0 hidden h-screen border-r lg:flex',
        dark ? 'border-white/10 text-white' : 'border-line bg-white',
      )}>
      <div className="mb-8 px-2 pt-1"><Logo dark={dark} /></div>

      <nav className="flex flex-col gap-0.5" aria-label="Menu utama">
        {MENU.map(({ label, icon: Icon, path }) => (
          <NavLink key={path} to={path}
            className={({ isActive }) => cx(
              'flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
              isActive
                ? (dark ? 'bg-white/15 text-white' : 'bg-canvas text-ink')
                : (dark ? 'text-white/70 hover:bg-white/10 hover:text-white' : 'text-ink-soft hover:bg-canvas hover:text-ink'),
            )}>
            {({ isActive }) => (
              <>
                <Icon size={17} strokeWidth={1.75} aria-hidden="true" className={isActive && !dark ? 'text-accent-deep' : undefined} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className={cx('mt-auto border-t pt-4', dark ? 'border-white/15' : 'border-line')}>
        <div className="flex items-center gap-3 px-2">
          <span aria-hidden="true" className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold', dark ? 'bg-white/20 text-white' : 'bg-canvas text-ink ring-1 ring-line')}>
            {(user?.nama || '?').charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.nama}</p>
            <p className={cx('truncate text-xs', dark ? 'text-white/60' : 'text-ink-soft')}>{user?.email}</p>
          </div>
          <button type="button" onClick={logout} aria-label="Keluar" title="Keluar"
            className={cx('flex h-8 w-8 items-center justify-center rounded-lg transition', dark ? 'text-white/70 hover:bg-white/10' : 'text-ink-soft hover:bg-canvas hover:text-expense-deep')}>
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  )
}

function MobileNav() {
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/95 backdrop-blur lg:hidden">
      {MENU.map(({ label, icon: Icon, path }) => (
        <NavLink key={path} to={path}
          className={({ isActive }) => cx('flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition', isActive ? 'text-accent-deep' : 'text-ink-soft')}>
          <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function MobileTopBar() {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <Logo />
      <button type="button" aria-label="Keluar" onClick={() => { clearUser(); navigate('/login', { replace: true }) }}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft hover:bg-canvas">
        <LogOut size={16} aria-hidden="true" />
      </button>
    </header>
  )
}

/** Page shell: sidebar on desktop, top bar + bottom tabs on mobile. */
export default function Layout({ children }) {
  const prefs = usePrefs()
  return (
    <div className="min-h-screen lg:flex">
      <Sidebar prefs={prefs} />
      <MobileTopBar />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8">
        <div className="mx-auto max-w-6xl animate-in">{children}</div>
      </main>
      <MobileNav />
    </div>
  )
}
