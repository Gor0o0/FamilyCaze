import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Coins } from 'lucide-react'

type PixelButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'soft' | 'gold' | 'quiet'
  icon?: ReactNode
}

export function PixelButton({ variant = 'soft', icon, className = '', children, ...props }: PixelButtonProps) {
  return <button className={`pixel-button pixel-button-${variant} ${className}`} {...props}>{icon}{children}</button>
}

export function ProgressBar({ value, max, label, className = '' }: { value: number; max: number; label?: string; className?: string }) {
  const percentage = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return <div className={`progress-bar ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
    <span style={{ width: `${percentage}%` }} />
  </div>
}

export function CurrencyDisplay({ value, label = 'Coins', className = '' }: { value: string | number; label?: string; className?: string }) {
  return <span className={`currency-display ${className}`} aria-label={`${value} ${label}`}><Coins size={18} aria-hidden="true"/><b>{value}</b><small>{label}</small></span>
}

export function WindowTag({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'gold' | 'blue' }) {
  return <span className={`window-tag window-tag-${tone}`}>{children}</span>
}
