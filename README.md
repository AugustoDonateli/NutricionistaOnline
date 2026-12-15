# Projeto: app de dieta personalizada para quem treina

> Nome provisório. A marca final ainda será definida e não usará "nutricionista".

Um app (iOS e Android) e um site para quem treina e quer **perder gordura** ou **ganhar massa muscular**. Ele monta, mantém e ajusta a alimentação no dia a dia com ajuda de IA, dentro dos limites legais da nutrição no Brasil.

## Documentos

| Documento | Conteúdo |
|---|---|
| [docs/pesquisa-de-viabilidade.md](docs/pesquisa-de-viabilidade.md) | O problema, tamanho do mercado, concorrência geral, barreiras legais, veredito |
| [docs/concorrencia-e-diferenciais.md](docs/concorrencia-e-diferenciais.md) | Raio-X dos concorrentes, o que copiar, melhorar e diferenciar, limites legais, usos de IA |
| [docs/visao-do-produto.md](docs/visao-do-produto.md) | Decisões tomadas, **Montador de Prato**, despensa, funcionalidades por fase, segurança |
| [docs/plano-comercial.md](docs/plano-comercial.md) | Modelo de receita, preço, lançamento, aquisição, retenção, métricas, empresa vendável |
| [docs/plano-de-desenvolvimento.md](docs/plano-de-desenvolvimento.md) | **Plano da versão funcional:** tecnologias, telas, regras do motor, banco de dados, IA, etapas M0 a M7 |

## Status

**Fase A (versão funcional) construída**, com visual provisório. Nome provisório no app: **Prato** (`app/src/brand.ts`).

- Cadastro com triagem de segurança, metas explicadas, montador de prato, cardápio da semana, registro (busca, código de barras, texto, foto, prato por quilo), despensa e lista de compras, progresso com tendência de peso, ajuste semanal, coach, perfil completo, privacidade (exportar e apagar) e lembretes.
- Funciona 100% no aparelho. Contas e IA ligam quando o Supabase estiver configurado.
- Decisões tomadas na construção e pendências: [plano de desenvolvimento, seção 13](docs/plano-de-desenvolvimento.md#13-decisões-tomadas-durante-a-construção).

| Pasta | Conteúdo |
|---|---|
| `app/` | App e site (Expo). Regras puras e testadas em `app/src/core/`, telas em `app/src/app/`, componentes base em `app/src/ui/`. |
| `supabase/` | Banco (migração com segurança por usuário) e funções de servidor (IA, cadastro, exclusão de conta). |
| `docs/` | Pesquisa, produto, plano comercial e plano de desenvolvimento. |
