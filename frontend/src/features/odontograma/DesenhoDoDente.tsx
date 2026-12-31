import { useId } from 'react'
import type { Face } from '@/api/tipos'
import type { Desenho, Marca } from './condicoes'
import { ALTURA, ehSuperior, formaDo, ladoDireito } from './formas'

const TRACO: Record<Marca, string> = {
  achado: 'stroke-a-fazer',
  planejado: 'stroke-a-fazer [stroke-dasharray:4_3]',
  feito: 'stroke-feito',
}

const HIGIDO: Desenho = { ausente: false, extrair: false, faces: {} }

/** Vista frontal: gengiva, raiz e coroa. Lado a lado, as gengivas formam uma arcada contínua. */
export function VistaFrontal({ dente, desenho = HIGIDO }: { dente: number; desenho?: Desenho }) {
  const { largura: l, coroa, raiz, canais } = formaDo(dente)
  const meio = l / 2
  const { ausente, extrair, fratura, endodontia, implante } = desenho
  const marcaDaCoroa = desenho.coroa
  const comRaiz = !ausente && !implante
  return (
    <svg viewBox={`0 0 ${l} ${ALTURA}`} className="block w-full overflow-visible" aria-hidden>
      <g transform={ehSuperior(dente) ? undefined : `matrix(1 0 0 -1 0 ${ALTURA})`} fill="none">
        <path className="fill-gengiva" d={`M-1-1H${l + 1}V61Q${meio} ${ausente ? 54 : 47} -1 61Z`} />
        {comRaiz && <path d={raiz} className="fill-raiz stroke-contorno/50" strokeWidth={1} />}
        {implante && (
          <g className={TRACO[implante]} strokeWidth={2.4} strokeLinecap="round">
            <path d={`M${meio} 56V16`} strokeWidth={5} />
            <path
              d={[20, 27, 34, 41, 48].map((y) => `M${meio - 8} ${y + 2}L${meio + 8} ${y - 2}`).join('')}
            />
          </g>
        )}
        {ausente ? (
          <path d={coroa} className="stroke-contorno/45 [stroke-dasharray:3_3]" strokeWidth={1.2} />
        ) : (
          <path
            d={coroa}
            className={`fill-esmalte ${marcaDaCoroa ? TRACO[marcaDaCoroa] : 'stroke-contorno/80'}`}
            strokeWidth={marcaDaCoroa ? 3.2 : 1.2}
          />
        )}
        {endodontia && comRaiz && (
          <path d={canais} className={TRACO[endodontia]} strokeWidth={2.6} strokeLinecap="round" />
        )}
        {fratura && (
          <path
            d={`M${meio - 9} 62L${meio + 2} 68L${meio - 4} 75L${meio + 8} 86`}
            className={TRACO[fratura]}
            strokeWidth={2.6}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {extrair && (
          <path
            d={`M${meio - 13} 24L${meio + 13} 84M${meio + 13} 24L${meio - 13} 84`}
            className="stroke-a-fazer"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  )
}

/**
 * As cinco faces vistas pela mastigação. Vestibular fica sempre para fora da boca (em cima na arcada
 * superior) e mesial sempre para a linha média.
 */
export function VistaDasFaces({
  dente,
  desenho = HIGIDO,
  aoClicar,
}: {
  dente: number
  desenho?: Desenho
  /** Atalho de mouse/toque: quem usa oferece também um controle acessível (checkbox). */
  aoClicar?: (face: Face) => void
}) {
  const id = useId()
  const anterior = dente % 10 <= 3
  // dentes anteriores têm borda incisal estreita em vez de face oclusal
  const [x1, x2, y1, y2] = anterior ? [10, 30, 17, 23] : [12, 28, 12, 28]
  const cima = `M0 0H40L${x2} ${y1}H${x1}Z`
  const baixo = `M0 40H40L${x2} ${y2}H${x1}Z`
  const esquerda = `M0 0L${x1} ${y1}V${y2}L0 40Z`
  const direita = `M40 0L${x2} ${y1}V${y2}L40 40Z`
  const superior = ehSuperior(dente)
  const caminhos: [Face, string][] = [
    ['V', superior ? cima : baixo],
    ['L_P', superior ? baixo : cima],
    ['M', ladoDireito(dente) ? direita : esquerda],
    ['D', ladoDireito(dente) ? esquerda : direita],
    ['O_I', `M${x1} ${y1}H${x2}V${y2}H${x1}Z`],
  ]
  const { faces, selante, coroa, ausente } = desenho
  const preenchimento = (marca: Marca | undefined) =>
    marca === 'planejado' ? `url(#${id}-hachura)` : undefined
  const cor = (marca: Marca | undefined) =>
    marca === 'achado' ? 'fill-a-fazer' : marca === 'feito' ? 'fill-feito' : marca ? '' : 'fill-esmalte'

  return (
    <svg viewBox="-3 -3 46 46" className="block w-full" aria-hidden>
      <defs>
        <clipPath id={`${id}-borda`}>
          <rect width={40} height={40} rx={anterior ? 14 : 10} />
        </clipPath>
        <pattern
          id={`${id}-hachura`}
          width={5}
          height={5}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width={5} height={5} className="fill-esmalte" />
          <rect width={2.4} height={5} className="fill-a-fazer" />
        </pattern>
      </defs>
      {!ausente && (
        <>
          <g clipPath={`url(#${id}-borda)`}>
            {caminhos.map(([face, d]) => (
              <path
                key={face}
                d={d}
                data-face={face}
                data-marca={faces[face]}
                fill={preenchimento(faces[face])}
                className={`stroke-contorno/60 ${cor(faces[face])} ${aoClicar ? 'cursor-pointer hover:opacity-70' : ''}`}
                strokeWidth={1}
                onClick={aoClicar && (() => aoClicar(face))}
              />
            ))}
          </g>
          {selante && (
            <path
              d="M14 20Q17 15 20 20T26 20"
              fill="none"
              className={TRACO[selante]}
              strokeWidth={2.8}
              strokeLinecap="round"
            />
          )}
        </>
      )}
      <rect
        width={40}
        height={40}
        rx={anterior ? 14 : 10}
        fill="none"
        className={
          ausente ? 'stroke-contorno/40 [stroke-dasharray:3_3]' : coroa ? TRACO[coroa] : 'stroke-contorno/80'
        }
        strokeWidth={coroa ? 3.4 : 1.2}
      />
    </svg>
  )
}
