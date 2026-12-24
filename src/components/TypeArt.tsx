import type { ProductType } from '../lib/catalog'

// Small drawings in the colours of the shopfront illustration.
const line = { stroke: '#4a2f36', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function Bean({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <ellipse rx="10" ry="7" fill="#6b4334" {...line} />
      <path d="M-9 1C-4 -4 3 4 9 -1" fill="none" {...line} strokeWidth={1.8} />
    </g>
  )
}

export function TypeArt({ type }: { type: ProductType | 'sales' }) {
  return (
    <svg className="type-art" viewBox="0 0 160 120" aria-hidden="true">
      {type === 'sales' && (
        <>
          <path d="M97 17l31 6c3 1 5 3 5 6l3 31c0 2-1 4-2 5l-43 43c-3 3-7 3-10 0L49 76" fill="#e9d3b4" {...line} />
          <path d="M43 18l33-3c2 0 4 1 6 2l43 43c3 3 3 7 0 10l-34 34c-3 3-7 3-10 0L38 61c-1-2-2-4-2-6l1-31c0-3 3-6 6-6z" fill="#a8412f" {...line} />
          <circle cx="55" cy="35" r="6.5" fill="#fffdf9" {...line} />
          <path d="M93 55L72 84" fill="none" stroke="#fffdf9" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="71" cy="62" r="6" fill="none" stroke="#fffdf9" strokeWidth="4.5" />
          <circle cx="94" cy="77" r="6" fill="none" stroke="#fffdf9" strokeWidth="4.5" />
        </>
      )}
      {type === 'beans' && (
        <>
          <path d="M51 30h58l7 76c0 3-2 5-5 5H49c-3 0-5-2-5-5z" fill="#c4908d" {...line} />
          <path d="M51 30l3-17h52l3 17z" fill="#a8726f" {...line} />
          <path d="M57 21h46" fill="none" {...line} strokeWidth={1.6} />
          <circle cx="80" cy="69" r="20" fill="#f8f3ec" {...line} />
          <Bean x={80} y={69} r={-38} />
          <Bean x={128} y={103} r={14} />
          <Bean x={31} y={104} r={-20} />
        </>
      )}
      {type === 'drip' && (
        <>
          <path d="M112 66h10c9 0 14 6 14 13s-6 14-16 14h-11" fill="none" {...line} strokeWidth={5} />
          <path d="M44 52h70l-5 47c-1 7-5 11-12 11H61c-7 0-11-4-12-11z" fill="#22313d" {...line} />
          <path d="M48 52l11-37h40l11 37-13 23H61z" fill="#fffdf9" {...line} />
          <path d="M55 31h48l7 21-13 23H61L48 52z" fill="#6b4334" {...line} />
          <path d="M59 15h40" fill="none" {...line} />
          <path d="M44 52H33M114 52h11" fill="none" {...line} strokeWidth={4} />
          <path d="M79 86c4 5 5 7 5 9a5 5 0 0 1-10 0c0-2 1-4 5-9z" fill="#c4908d" />
        </>
      )}
      {type === 'capsules' && (
        <>
          <path d="M66 50h62l-10 47c-1 5-4 8-9 8H85c-5 0-8-3-9-8z" fill="#8b5e49" {...line} />
          <ellipse cx="97" cy="50" rx="37" ry="9" fill="#e9d3b4" {...line} />
          <path d="M80 72l3 22M97 74v22M114 72l-3 22" fill="none" {...line} strokeWidth={1.8} />
          <g transform="translate(46 80) rotate(-62)">
            <path d="M-24 -4h48l-8 32c-1 4-3 6-7 6H-9c-4 0-6-2-7-6z" fill="#c4908d" {...line} />
            <ellipse cy="-4" rx="29" ry="8" fill="#f8f3ec" {...line} />
          </g>
        </>
      )}
      {type === 'gear' && (
        <>
          <path d="M106 68h9c8 0 12 5 12 12s-5 13-14 13h-5" fill="none" {...line} strokeWidth={4.5} />
          <path d="M59 58h42l10 38c2 9-3 15-11 15H60c-8 0-13-6-11-15z" fill="#e9eeee" {...line} />
          <path d="M52 84h56l3 13c2 8-3 14-11 14H60c-8 0-13-6-11-14z" fill="#6b4334" {...line} />
          <path d="M46 12h68L92 48H68z" fill="#fffdf9" {...line} />
          <path d="M61 14l12 32M80 14v32M99 14L87 46" fill="none" {...line} strokeWidth={1.8} />
          <path d="M57 53h46" fill="none" {...line} strokeWidth={7} />
        </>
      )}
    </svg>
  )
}
