/** Nome social em destaque quando existir, com o nome civil como informação secundária. */
export function NomeDoPaciente({ nome, nomeSocial }: { nome: string; nomeSocial: string | null }) {
  if (!nomeSocial) return <span className="font-semibold">{nome}</span>
  return (
    <span>
      <span className="font-semibold">{nomeSocial}</span>
      <span className="block font-sans text-sm font-normal text-muted-foreground">Nome civil: {nome}</span>
    </span>
  )
}
