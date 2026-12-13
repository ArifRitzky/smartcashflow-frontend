import { useEffect, useId } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../lib/cx'
import { CircleCheck, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react'


const BUTTON_VARIANTS = {
  primary: 'bg-accent-deep text-white hover:brightness-110',
  secondary: 'bg-white text-ink ring-1 ring-line hover:bg-canvas',
  ghost: 'text-ink-soft hover:bg-ink/5 hover:text-ink',
  danger: 'text-expense-deep hover:bg-expense/10',
}

const BUTTON_SIZES = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-sm gap-2' }

const buttonClass = (variant, size, className) => cx(
  'inline-flex items-center justify-center rounded-lg font-medium transition',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
  'disabled:pointer-events-none disabled:opacity-50',
  BUTTON_SIZES[size], BUTTON_VARIANTS[variant], className,
)

export function Button({ variant = 'primary', size = 'md', className, children, ...props }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props}>{children}</button>
}

/** A router link styled as a button (never a button inside a link). */
export function ButtonLink({ variant = 'primary', size = 'md', className, children, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props}>{children}</Link>
}

export function Card({ flush = false, className, children, ...props }) {
  return <div className={cx('rounded-xl border border-line bg-white', !flush && 'p-5', className)} {...props}>{children}</div>
}

export function CardTitle({ children, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold text-ink">{children}</h2>
      {action}
    </div>
  )
}

/** Square icon tile. `color` tints it (wallet identity); without it, it is neutral. */
export function IconTile({ icon: Icon, color, size = 'md' }) {
  const sizes = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-lg' }
  return (
    <span aria-hidden="true" className={cx('inline-flex shrink-0 items-center justify-center', sizes[size], !color && 'bg-canvas text-ink-soft')}
      style={color ? { background: `${color}1a`, color } : undefined}>
      <Icon size={size === 'sm' ? 16 : 18} strokeWidth={1.75} />
    </span>
  )
}

export function Stat({ label, value, hint, valueClass }) {
  return (
    <Card>
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className={cx('mt-1 truncate text-lg font-semibold tracking-tight tabular-nums sm:text-2xl', valueClass || 'text-ink')}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </Card>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
      {Icon && <span aria-hidden="true" className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-ink-soft"><Icon size={18} strokeWidth={1.75} /></span>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Memuat...' }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-ink-soft" role="status">
      <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />{label}
    </div>
  )
}

const ALERTS = {
  error: { cls: 'border-expense/30 bg-expense/5 text-expense-deep', Icon: TriangleAlert },
  warning: { cls: 'border-warn/40 bg-warn/10 text-warn-deep', Icon: TriangleAlert },
  success: { cls: 'border-income/30 bg-income/5 text-income-deep', Icon: CircleCheck },
  info: { cls: 'border-line bg-white text-ink-soft', Icon: Info },
}

export function Alert({ tone = 'error', children }) {
  const { cls, Icon } = ALERTS[tone] || ALERTS.error
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm', cls)}>
      <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className="max-h-[92vh] w-full max-w-md animate-in overflow-y-auto rounded-t-xl bg-white p-6 shadow-xl sm:rounded-xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-ink/5 hover:text-ink">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const fieldClass = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-soft/70 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'

/** Label + control + optional hint. `children` receives the generated id. */
export function Field({ label, hint, optional, children }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}{optional && <span className="ml-1 font-normal text-ink-soft">(opsional)</span>}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
    </div>
  )
}

export function Input({ className, ...props }) {
  return <input className={cx(fieldClass, className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return <select className={cx(fieldClass, 'cursor-pointer', className)} {...props}>{children}</select>
}

/** Segmented control: options = [{ value, label }]. */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-lg bg-canvas p-1 ring-1 ring-line">
      {options.map((o) => {
        const active = value === o.value
        return (
          <button key={o.value} type="button" role="radio" aria-checked={active} onClick={() => onChange(o.value)}
            className={cx('flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition',
              active ? 'bg-white text-ink shadow-sm ring-1 ring-line' : 'text-ink-soft hover:text-ink')}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function ProgressBar({ value, color, label }) {
  const pct = Math.max(0, Math.min(100, value || 0))
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color || 'var(--color-accent)' }} />
    </div>
  )
}

export function Badge({ children, className }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-md bg-canvas px-2 py-0.5 text-xs font-medium text-ink-soft ring-1 ring-line', className)}>{children}</span>
}
