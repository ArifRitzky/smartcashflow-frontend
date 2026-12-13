import { cx } from '../lib/cx'

/**
 * The mark: a ring split into three segments around a centre, i.e. one income
 * divided into several pots, which is what the app does with every income.
 * Its colour follows the accent chosen in Settings.
 */
export function LogoMark({ size = 32, className }) {
  return (
    <span aria-hidden="true" className={cx('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[30%] shadow-sm', className)}
      style={{
        width: size, height: size,
        // soft light from the top-left over the accent gradient
        background: 'radial-gradient(120% 90% at 15% 0%, rgba(255,255,255,0.3), transparent 55%), linear-gradient(145deg, var(--color-accent) 0%, var(--color-accent-deep) 100%)',
      }}>
      <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} fill="none" className="relative">
        <g strokeWidth="3.6" strokeLinecap="round" fill="none" stroke="#fff">
          <path d="M12 3.2a8.8 8.8 0 0 1 8.4 6.2" />
          <path d="M20.6 13.4a8.8 8.8 0 0 1-6.9 7.2" opacity="0.85" />
          <path d="M9.6 20.5a8.8 8.8 0 0 1-5.9-11" opacity="0.7" />
        </g>
        <circle cx="12" cy="12" r="2.3" fill="#fff" />
      </svg>
    </span>
  )
}

/** Mark + wordmark. `dark` is for coloured or dark backgrounds. */
export function Logo({ dark = false, size = 32 }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={cx('text-[15px] font-semibold tracking-tight', dark ? 'text-white' : 'text-ink')}>
        SmartCash<span className={dark ? 'text-white/70' : 'text-accent-deep'}>Flow</span>
      </span>
    </div>
  )
}
