# Frontend

React + TypeScript + Vite, TanStack Router/Query, shadcn/ui, react-hook-form + zod.

```bash
npm install
npm run dev          # http://localhost:5173 (proxy de /api para o backend em :8080)
npm test             # Vitest + Testing Library + MSW
npm run lint         # oxlint
npm run typecheck
npm run api:gerar    # regenera src/api/schema.d.ts a partir de ../backend/openapi.json
```

## Organização

```
src/
├── api/          cliente HTTP (sessão, CSRF, ETag, ProblemDetail) e tipos gerados do OpenAPI
├── features/     código por domínio (auth, pacientes, prontuario, odontograma): consultas, formulários, componentes
├── routes/       rotas por arquivo (TanStack Router); _app = área autenticada
├── components/   componentes compartilhados; ui/ = shadcn
├── lib/          formatação e validação (CPF, telefone, datas)
└── test/         API falsa (MSW) e helpers de teste
```

## Decisões

- **Tipos da API gerados do contrato** (`backend/openapi.json`), nunca escritos à mão. O CI falha se
  o contrato mudar sem regenerar.
- **Mesma origem**: em dev o Vite faz proxy de `/api`; no Docker, o nginx. Sessão por cookie e CSRF
  funcionam sem CORS.
- **Concorrência**: a versão (ETag) lida é enviada no `If-Match`. Se o registro mudar durante a edição (412
  ao salvar ou atualização em segundo plano), `useEdicaoConcorrente` mantém o que foi digitado, inclui o que
  só a outra pessoa alterou e lista os campos alterados pelos dois. Não use a versão como `key` do
  formulário: isso o recria e apaga o texto.
- **Sessão expirada**: um 401 pede a senha por cima da página, sem desmontá-la. Nada do que foi digitado vai
  para o armazenamento do navegador, porque são dados de saúde: recarregar ou fechar a aba ainda descarta.
- **Cores**: verde de campo cirúrgico na identidade. Vermelho (a fazer) e azul (feito) são reservados ao
  odontograma, pela convenção clínica; os tokens ficam em `src/index.css`. Títulos em Gabarito, texto em
  Hanken Grotesk.
- **Odontograma em SVG próprio**: cada dente é um botão com descrição em texto; planejado é hachurado ou
  tracejado, para não depender só da cor.
- **Testes de tela inteira**: a aplicação é renderizada com rotas, guards e QueryClient reais contra
  uma API falsa em memória (MSW) que reproduz as regras do backend relevantes para a UI.
