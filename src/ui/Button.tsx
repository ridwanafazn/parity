import type { ButtonHTMLAttributes } from 'react'

export function Button({ className = '', onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`h-10 rounded-md border border-border bg-surface px-3 text-sm font-medium transition-colors duration-150 hover:border-muted active:bg-bg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border ${className}`}
      {...props}
      onClick={(e) => {
        // Klik mouse tidak boleh menahan fokus, supaya Spasi tetap berarti "Lanjut".
        if (e.detail > 0) e.currentTarget.blur()
        onClick?.(e)
      }}
    />
  )
}
