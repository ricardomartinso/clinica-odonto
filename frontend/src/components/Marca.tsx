/** Símbolo da clínica: um molar com a linha da gengiva. Usa a cor do texto. */
export function Marca({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M12 4.6C10.4 3.1 8.5 2.6 6.8 3.1 3.9 3.8 2.8 6.8 3.5 9.7c.4 1.8 1.1 3.3 1.4 5.1.4 2.3.7 5.9 2.5 5.9 1.6 0 1.8-2.7 2.2-4.6.3-1.3 1-2.1 2.4-2.1s2.1.8 2.4 2.1c.4 1.9.6 4.6 2.2 4.6 1.8 0 2.1-3.6 2.5-5.9.3-1.8 1-3.3 1.4-5.1.7-2.9-.4-5.9-3.3-6.6-1.7-.5-3.6 0-5.2 1.5Z"
      />
      <path
        stroke="var(--gengiva)"
        strokeWidth={2}
        strokeLinecap="round"
        d="M6.6 10.4c3.4 1.5 7.4 1.5 10.8 0"
      />
    </svg>
  )
}
