# Plano de desenvolvimento: versão funcional (Fase A)

**Data:** 15/12/2026
**Base:** [visao-do-produto.md](visao-do-produto.md) · [plano-comercial.md](plano-comercial.md)

---

## 0. Ordem do projeto

| Fase | O que é | Quando |
|---|---|---|
| **A. Produto funcional** | Todas as mecânicas funcionando, com visual **limpo e "ok"** (sem a estética final). O montador de prato usa imagens provisórias. | **Agora** (este plano) |
| **B. Identidade visual** | Definir juntos o estilo, o design system, as telas finais e as **imagens do montador geradas no Higgsfield**. | Depois da Fase A |
| **C. Beta** | Testar com amigos e colegas de academia, medir uso e corrigir. | Depois da Fase B |
| **D. Landing page** | Página de vendas profissional, com muitas animações e acabamento detalhado, já no estilo definido. | Por último |

---

## 1. Princípios técnicos

O visual vai mudar bastante na Fase B. Por isso a Fase A é construída de modo que **trocar a aparência não exija reescrever a lógica**:

1. **Lógica separada da aparência.** Cálculos e regras (metas, montador, ajuste semanal, triagem) ficam em módulos de código puro, testados automaticamente. As telas só exibem.
2. **Tokens de design.** Cores, fontes, espaçamentos, bordas e sombras ficam definidos **num único lugar**. Mudar o estilo é editar esse arquivo e os componentes base.
3. **Componentes base próprios** (botão, cartão, campo, barra de macros, chip de alimento...) são usados em todas as telas. Na Fase B redesenhamos esses componentes e o app inteiro muda junto.
4. **Uma base de código** para iOS, Android e o site no computador.
5. **Segurança desde o início:**
   - cada usuário só acessa os próprios dados (regras no banco);
   - a chave da IA fica só no servidor, nunca dentro do app.
6. **Testes automáticos** nos cálculos de nutrição, que são a parte que não pode errar.

---

## 2. Tecnologias

| Camada | Escolha | Por quê |
|---|---|---|
| App + site | **Expo (SDK 58, React Native 0.88) + Expo Router**, em TypeScript | Um código só gera o app de iOS, o de Android e o site. Navegação por arquivos. |
| Estilo | **Tokens tipados + StyleSheet** + componentes base próprios (`app/src/ui/`) | Tokens centralizados, fácil de reestilizar na Fase B. Funciona no app e na web. *Mudou na construção: o NativeWind foi trocado por tokens próprios (ver seção 13).* |
| Animações e gestos | **Reanimated + Gesture Handler** | Alimentos "caindo" no prato, arrastar a porção, transições. |
| Dados no app | **TanStack Query** (dados do servidor) + **Zustand** (estado local) + **zod** (validação) | Padrão moderno, simples e testável. |
| Backend | **Supabase** (banco Postgres, login, arquivos, funções de servidor) | O Supabase já está conectado nesta sessão. Tem plano gratuito, segurança por usuário e funções para chamar a IA. |
| IA | **Claude API (Anthropic)**, chamada pelas funções do Supabase | Entende português, analisa fotos e devolve JSON validado. Detalhes na seção 7. |
| Banco de alimentos | TACO (desenvolvimento) + **Open Food Facts** (código de barras) | Ver seção 5. |
| Testes | Testes unitários nos cálculos + **Playwright** na versão web | Eu consigo testar e tirar prints automaticamente. |
| Publicação de teste | Link web a cada etapa + **Expo Go** ou build de desenvolvimento no celular | Você testa no navegador e no celular. |

**Estrutura do repositório:**

- `app/`: o app (Expo). O código puro de regras fica em `app/src/core/`.
- `supabase/`: banco (migrações), regras de segurança e funções de servidor.
- `docs/`: documentação.
- `landing/`: landing page, na Fase D. Será um projeto separado, otimizado para Google e animações.

---

## 3. Mapa de telas (Fase A)

**Navegação principal (abas):** Hoje · Cardápio · ➕ Registrar · Progresso · Coach. O **Perfil** fica no topo.

### Primeiro acesso

1. **Boas-vindas.** Uma frase e o botão "Montar meu primeiro prato".
2. **Mini-cadastro**, com 3 ou 4 perguntas: objetivo, sexo, idade, peso, altura.
3. **Primeiro prato montado**, **antes de criar a conta**. É o momento "uau".
4. **Criar conta** (e-mail ou Google).
5. **Cadastro completo + triagem:** rotina, treino (dias e horário), número de refeições, preferências e restrições, orçamento, região, perguntas de segurança.
6. **Metas calculadas e explicadas.** O usuário pode ajustá-las.

### Uso diário

| Tela | O que faz |
|---|---|
| **Hoje** | Metas do dia (dia de treino ou de descanso), anéis ou barras de calorias e macros, lista das refeições do dia com **"Segui"**, o que falta de proteína. |
| **Montador de Prato** (abre a partir de cada refeição) | Prato montado; tocar para trocar; arrastar a porção; macros ao vivo; medida caseira; "Segui este prato"; compartilhar. |
| **Cardápio** | Semana em grade, gerar ou regerar um dia ou a semana, travar refeições favoritas, lista de compras com custo, **despensa**. |
| **Registrar** | Busca no banco, recentes e favoritos, código de barras, **texto livre**, **foto**, **modo por quilo** (foto + peso da comanda), refeições salvas. |
| **Progresso** | Peso diário com linha de tendência, medidas, fotos privadas, **check-in semanal** com ajuste sugerido. |
| **Coach** | Chat com IA que conhece o seu dia, com sugestões rápidas ("o que como agora?", "troca para o jantar"). |
| **Perfil** | Dados, metas (manual ou automática), preferências, notificações, privacidade (exportar ou apagar dados), plano (estrutura do premium, sem cobrança real nesta fase). |

---

## 4. Mecânicas: as regras do motor

> Todas as regras abaixo serão **revisadas pelo nutricionista responsável técnico** antes do beta. Os números são o ponto de partida, baseados na literatura.

### 4.1 Triagem

O cadastro bloqueia, com uma mensagem acolhedora indicando procurar um profissional:

- menores de 18 e pessoas com 60 anos ou mais;
- gestantes e lactantes;
- doenças crônicas (diabetes, renal, hepática, cardíaca);
- histórico de transtorno alimentar;
- uso de medicação para emagrecer;
- IMC abaixo de 18,5 com objetivo de perder peso.

### 4.2 Cálculo das metas

- **Metabolismo basal: equação de Mifflin-St Jeor.** Foi a equação mais precisa numa revisão sistemática com adultos saudáveis, embora possa errar no nível individual.
  - Homens: 10 × peso + 6,25 × altura − 5 × idade + 5
  - Mulheres: 10 × peso + 6,25 × altura − 5 × idade − 161
- **Gasto total:** basal × fator de atividade (rotina + dias de treino), com fatores de 1,2 a 1,9.
- **Objetivo:**
  - **Perder gordura:** déficit para perder de **0,5% a 1% do peso por semana** (padrão de 0,5%, teto de 1%). Esse é o ritmo que preserva melhor a massa magra segundo Helms et al., 2014.
  - **Ganhar massa:** superávit de **10% a 20%**, buscando ganhar de **0,25% a 0,5% do peso por semana**. Iniciantes ficam no topo da faixa, avançados mais perto do mínimo (Iraki et al., 2019).
  - **Recomposição ou manutenção:** calorias de manutenção com proteína alta.
- **Proteína:** de 1,6 a 2,2 g/kg, mais alta em déficit. Para IMC alto, usar um peso de referência (regra a definir com o nutricionista).
- **Gordura:** mínimo de cerca de 0,6 g/kg (de 20% a 30% das calorias).
- **Carboidrato:** o restante das calorias.
- **Pisos de segurança:**
  - nunca abaixo do metabolismo basal estimado;
  - nunca abaixo da referência convencional de 1.200 kcal (mulheres) ou 1.500 kcal (homens);
  - o nutricionista confirma esses valores.
- **Dia de treino e de descanso (opcional):** mais carboidrato nos dias de treino, mantendo o mesmo total semanal.
- **Por refeição:** as metas do dia são divididas pelo número de refeições escolhido, com de 20 a 40 g de proteína em cada uma.

### 4.3 Ajuste semanal adaptativo

- **Peso de tendência:** média móvel que dá mais peso às pesagens recentes. Isso filtra as oscilações diárias de água e sal (mesma lógica do MacroFactor).
- **Gasto real estimado:** ingestão média registrada − (variação do peso de tendência × cerca de 7.700 kcal por kg) ÷ dias.
  - Nas primeiras 2 ou 3 semanas, esse valor é misturado com a fórmula, até haver dados suficientes.
  - Os 7.700 kcal por kg são uma regra prática.
- **Check-in semanal:**
  - compara o ritmo real com o ritmo-alvo;
  - **sugere** um ajuste de 100 a 200 kcal, explicado em uma frase;
  - o usuário **aceita ou recusa**;
  - o ajuste respeita os pisos e os limites de ritmo.

### 4.4 Montador de prato

**Dados de cada alimento:**

- zona no prato (base, proteína, leguminosa, salada, extra);
- macros por 100 g;
- medidas caseiras;
- imagens por faixa de porção (provisórias na Fase A).

**Quem faz o quê:**

- **A IA ou as regras escolhem QUAIS alimentos** entram, considerando preferências, despensa, orçamento e variedade.
- **Um calculador em código decide QUANTO de cada um** para bater a meta da refeição:
  1. proteína primeiro;
  2. depois carboidrato;
  3. a gordura ajusta o total;
  4. vegetais à vontade;
  5. arredondamento para medidas caseiras.
- Fazer o cálculo em código deixa o montador **rápido, barato, consistente e sem erro de conta**. A IA nunca calcula as quantidades.

**Interações:**

- **Trocar:** mostra alternativas equivalentes já recalculadas.
- **Ajustar a porção:** o resto do prato e o restante do dia se recalculam.
- **Segui este prato:** registra a refeição e dá baixa na despensa.
- **Compartilhar:** gera uma imagem do prato.

**Recipientes na Fase A:** prato e bowl. Copo, marmita e pão ou tapioca entram na Fase B junto com as imagens.

### 4.5 Cardápio do dia e da semana

- Gera as refeições do dia ou da semana a partir das metas, preferências, restrições, orçamento e **despensa**. Usa o montador para cada refeição.
- Refeições podem ser **travadas** (favoritas que se repetem), e dá para regenerar só um dia.
- **Lista de compras** gerada a partir do cardápio, descontando o que já há na despensa. O **custo estimado** vem de uma tabela própria de preços médios.

### 4.6 Registro

- **Segui o plano:** um toque. É o registro por exceção.
- Busca no banco, com recentes e favoritos no topo e medidas caseiras.
- **Código de barras** via Open Food Facts.
- **Texto livre:** "comi 2 pães com ovo e café com leite" → a IA separa os alimentos e as gramas, e o usuário confirma.
- **Foto:** a IA identifica os alimentos. O app pede confirmação da porção com as opções visuais do montador.
- **Modo por quilo:** foto do prato + o peso da comanda. A IA divide os gramas entre os alimentos.
- Refeições salvas para repetir com um toque.

### 4.7 Despensa e compras

- Adicionar itens manualmente, por código de barras ou por **foto da geladeira ou do armário**: a IA lista e o usuário confirma.
- Baixa automática quando o usuário segue um prato.
- **Cupom fiscal (QR da NFC-e):** começa como pesquisa técnica, porque o formato varia por estado. Entra só depois de validado.

### 4.8 Progresso

- Peso diário com linha de tendência, medidas e fotos guardadas com acesso só do dono.
- Check-in semanal (4.3) com resumo e conquistas.

### 4.9 Coach com IA

- Conhece o contexto: metas, o que já foi comido hoje, treino do dia, despensa, preferências.
- Pode sugerir trocas, montar uma refeição e tirar dúvidas gerais.
- **Limites:**
  - não fala como nutricionista;
  - não trata doenças;
  - não indica dose de suplemento;
  - detecta sinais de transtorno alimentar e pedidos extremos, e nesses casos indica ajuda profissional.

---

## 5. Banco de alimentos

- **Fase A:** uma base inicial curada de **300 a 500 alimentos comuns no Brasil**, com valores da TACO (NEPA/Unicamp) para desenvolvimento e testes. Cada alimento recebe **medidas caseiras**: colher, concha, escumadeira, fatia, unidade.
- **Código de barras:** Open Food Facts. É gratuito sob a licença ODbL, que exige **atribuição** ("© Open Food Facts contributors") e compartilhamento de derivações da base. Também é preciso preencher o formulário de uso da API.
- **Antes de vender:**
  - **licenciar a TBCA (USP)**, que é paga para uso em outras ferramentas;
  - e/ou **confirmar por escrito os termos da TACO** com a NEPA/Unicamp, que não deixa clara a licença para uso comercial.

---

## 6. Banco de dados (tabelas principais)

Todas as tabelas com dados pessoais têm **segurança por usuário**: cada pessoa só lê e escreve os próprios registros.

| Tabela | Guarda |
|---|---|
| `profiles` | Dados do usuário, objetivo, rotina, preferências, orçamento, região |
| `screening` | Respostas da triagem e resultado |
| `goals` | Metas com histórico de versões (cada ajuste semanal gera uma versão nova) |
| `foods`, `food_measures`, `food_images` | Alimentos, medidas caseiras, imagens por porção |
| `meal_plans`, `plan_meals`, `plate_items` | Cardápios, refeições e itens de cada prato |
| `food_logs` | O que foi comido (origem: plano, busca, barras, texto, foto, quilo) |
| `weights`, `measurements`, `progress_photos` | Progresso |
| `pantry_items`, `shopping_lists`, `prices` | Despensa, compras, preços médios |
| `weekly_checkins` | Check-ins e ajustes aceitos ou recusados |
| `coach_threads`, `coach_messages` | Conversas com o coach |
| `ai_usage` | **Custo de IA por usuário e por função**, para controlar o gasto |
| `subscriptions` | Estrutura do premium (sem cobrança real na Fase A) |

---

## 7. IA: onde, como e quanto custa

| Função | Entrada | Saída |
|---|---|---|
| Interpretar texto livre | Frase em português | JSON validado: alimentos, quantidade, gramas estimadas |
| Analisar foto da refeição ou modo por quilo | Imagem (+ peso total) | JSON: alimentos, gramas estimadas, confiança |
| Ler a foto da despensa | Imagem | JSON: lista de itens |
| Escolher o cardápio | Metas, preferências, despensa, orçamento | JSON: quais alimentos por refeição. **As gramas são calculadas em código.** |
| Coach | Mensagem + contexto do dia | Texto em tempo real (streaming) |

**Como implementar:**

- **Todas as chamadas passam por funções no servidor** (Supabase Edge Functions). A chave da API fica guardada como segredo no Supabase.
- Respostas em **JSON com formato obrigatório** (saída estruturada), validadas antes de entrar no banco.
- **Cache de prompt** para as instruções fixas e as regras, o que reduz custo e tempo de resposta.
- **Nível de esforço por função:** baixo para interpretar texto, médio para o coach.
- **Tratamento de recusa:** fallback automático configurado.
- **Limite de uso por usuário por dia** (principalmente no plano grátis).
- **Registro de custo** em `ai_usage`.
- **Mínimo de dados pessoais:** nada de nome ou e-mail vai para a IA (LGPD).

**Modelo e preço:**

- Padrão: **Claude Opus 5.5** (`claude-opus-5-5`), a US$ 4 por milhão de tokens de entrada e US$ 20 por milhão de saída (tabela de preços de nov/2026).
- **Estimativa grosseira**, a medir no beta:
  - analisar uma foto: cerca de 1 a 2 centavos de dólar;
  - interpretar um texto: cerca de 1 centavo;
  - uma mensagem do coach: cerca de 1 a 2 centavos (menos com cache).
- **Decisão sua, depois de medir:** se o custo por usuário ficar alto para o preço da assinatura, existem modelos mais baratos para as funções de alto volume:
  - Claude Sonnet 5.5: US$ 2 / US$ 10 por milhão de tokens;
  - Claude Haiku 5.5: US$ 0,10 / US$ 0,50 por milhão de tokens.

  Comparamos a qualidade na prática antes de trocar.

---

## 8. Etapas de construção

Cada etapa termina com **algo testável**: um link web e, quando fizer sentido, um teste no celular.

| Etapa | Entrega | Pronto quando... |
|---|---|---|
| **M0. Fundação** | Projeto Expo + Router + NativeWind + tokens + componentes base. Supabase com login, tabelas e segurança. Testes automáticos configurados. Primeiro link web. | Login funciona na web e no celular, e o app abre com a navegação de abas vazia. |
| **M1. Perfil, triagem e metas** | Mini-cadastro, cadastro completo, triagem, motor de cálculo com testes, tela Hoje com as metas. | Metas corretas para casos de teste, triagem bloqueando os grupos de risco, metas editáveis. |
| **M2. Alimentos e registro manual** | Banco inicial (300 a 500 alimentos + medidas caseiras), busca, recentes e favoritos, código de barras, diário do dia. | Dá para registrar um dia inteiro pela busca e pelo código de barras, e os totais batem. |
| **M3. Montador de prato** | Calculador de porções, zonas, trocar, ajustar porção, "segui este prato", compartilhar. Imagens provisórias. Primeiro prato **antes** do cadastro. | O prato bate a meta da refeição com margem pequena, as trocas mantêm os macros e o registro em um toque funciona. |
| **M4. Cardápio, despensa e compras** | Cardápio do dia e da semana, travar e regerar, despensa (manual e código de barras), lista de compras com custo. | Uma semana gerada respeita as metas e preferências e usa a despensa primeiro, e a lista sai certa. |
| **M5. IA** | Texto livre, foto (+ confirmação visual), modo por quilo, foto da despensa, coach, regras de segurança, limites e registro de custo. | Os fluxos de IA funcionam ponta a ponta, as saídas são sempre válidas e o custo por chamada aparece no painel. |
| **M6. Progresso e ajuste semanal** | Peso e tendência, medidas, fotos, check-in semanal com ajuste sugerido. | Uma simulação de 4 semanas de dados gera ajustes coerentes e respeita os pisos. |
| **M7. Acabamento funcional** | Perfil completo, privacidade (exportar e apagar), notificações, estrutura premium, testes ponta a ponta, correções. | Um fluxo completo (cadastro → semana de uso → check-in) passa nos testes automáticos na web. |

---

## 9. Visual da Fase A ("ok", não final)

- **Visual limpo e neutro:** fonte do sistema, cinzas mais uma cor de destaque, espaçamento consistente, modo claro.
- **Boas práticas de usabilidade** levantadas na pesquisa:
  - cadastro curto, com o resto adiado;
  - permissões (câmera, notificações) pedidas **só quando forem necessárias**;
  - repetir um registro em **um toque**;
  - várias formas de registrar;
  - deixar o usuário **corrigir a IA** com facilidade.
- **Acessibilidade básica:** contraste, áreas de toque grandes, textos legíveis.
- **Montador com imagens provisórias:** formas coloridas por tipo de alimento, com o nome e as gramas. A mecânica fica pronta, e a troca pelas imagens reais acontece na Fase B.

## 10. Imagens do montador (Fase B, com Higgsfield)

- Gerar a **biblioteca uma única vez**, com um prompt padrão (vista de cima, mesma luz, mesmo prato, fundo neutro). Depois: remover o fundo, padronizar a escala e criar **várias porções por alimento**.
- **Calibrar visualmente** cada porção com uma referência real, para que "150 g de arroz" pareça 150 g.
- **Conferir os termos de uso comercial** das imagens geradas no Higgsfield, porque elas viram patrimônio do produto.

---

## 11. Como você vai testar

- **No navegador:** um link de teste ao fim de cada etapa.
- **No celular:** pelo app **Expo Go** ou por uma build de desenvolvimento (precisa de uma conta Expo gratuita).
- **Testes automáticos meus:** cálculos com testes unitários, e fluxos da versão web com Playwright e prints das telas.

---

## 12. Fora da Fase A

- Estética final e imagens reais do montador (Fase B).
- Landing page (Fase D).
- Pagamentos reais.
- Nutricionistas parceiros.
- Painéis B2B.
- WhatsApp.
- Leitura do cupom fiscal (só pesquisa técnica em paralelo).

---

## 13. Decisões tomadas durante a construção

O que mudou em relação ao plano acima, e por quê.

| Tema | Decisão | Motivo |
|---|---|---|
| Estilo | Tokens tipados + StyleSheet no lugar do NativeWind | Menos dependências e configuração. O efeito é o mesmo: trocar o visual é editar `app/src/ui/theme.ts` e os componentes base. |
| Dados | **Local primeiro.** Tudo fica no aparelho (Zustand persistido) e o Supabase guarda uma cópia quando há conta. Conflito: vence a alteração mais recente de cada registro. | O app funciona sem internet e sem servidor. A conta só é necessária para a IA e para usar em outro aparelho. |
| Banco | Tabelas genéricas (`user_id, id, data jsonb, updated_at, deleted`) com segurança por usuário (RLS) | Um só formato de sincronização para todas as coleções. |
| Aparelho novo | Ao entrar numa conta que já tem perfil, a nuvem sempre vence o cadastro em andamento | Evita apagar o perfil da nuvem com um cadastro vazio. |
| Cadastro | Função `signup` cria a conta já confirmada | O e-mail padrão do Supabase só entrega para a equipe do projeto. Quando houver SMTP próprio, volta para a confirmação por e-mail. |
| Código de barras | Open Food Facts chamado direto do app | Base aberta, sem chave. O identificador do app é genérico (sem dados pessoais). |
| Fotos de progresso | Ficam só no aparelho, nunca vão para a nuvem | Privacidade (são as fotos mais sensíveis do app). |
| IA | Funções `ai-meal`, `ai-pantry` e `ai-coach` no Supabase, com SDK oficial da Anthropic | A chave fica só nos segredos do Supabase. |
| IA: segurança | Consentimento antes do primeiro uso (LGPD), sem nome ou e-mail no contexto, recusa com fallback automático no servidor, saída em JSON validado | Ver seção 7. |
| IA: custo | Limite por pessoa por dia (`AI_DAILY_LIMIT`, padrão 30) e teto de gasto no mês (`AI_MONTHLY_BUDGET_USD`, padrão US$ 3). Custo de cada chamada registrado em `ai_usage`. | Proteger o crédito de testes. Ao excluir uma conta, o registro de custo fica anônimo, para o limite do mês não zerar. |
| IA: catálogo | `app/scripts/build_ai_catalog.mjs` gera a lista de alimentos e itens de mercado que a IA pode usar | A IA escolhe IDs do nosso banco; as gramas e os macros vêm do nosso banco, não da IA. |
| IA: sem servidor | Texto e prato por quilo têm um modo local (interpretador próprio, sem IA) | O registro continua funcionando quando a IA está desligada. |
| Metas | Ao mudar o perfil, as metas automáticas mantêm o ajuste aprendido nas semanas anteriores (até ±600 kcal) | O ajuste semanal descobre o gasto real; recalcular só pela fórmula jogaria isso fora. |
| Metas manuais | Permitidas, com bloqueio abaixo do mínimo seguro e avisos de proteína e gordura | Dar controle sem abrir mão da segurança. |
| Lembretes | Notificações locais (refeições, pesagem, ajuste semanal), só no app | No navegador não há agendamento confiável. |
| Link de teste | **Vercel** (Root Directory: `app`; o `app/vercel.json` já define build, pasta de saída e rotas). O GitHub Actions (`.github/workflows/ci.yml`) só verifica tipos, testes e build. | Escolha sua. As variáveis públicas do Supabase estão em `app/.env`, então não é preciso configurar nada na Vercel. |
| Supabase | Projeto `prato-app` (São Paulo, plano gratuito). | O projeto "recomendar-musicas" foi pausado para liberar a vaga, com a sua autorização. |
| Publicação das funções | Cada função no Supabase é um arquivo pequeno que importa o código do repositório **fixado num commit** (`raw.githubusercontent.com/.../<commit>/supabase/functions/<nome>/index.ts`). O Supabase empacota tudo na hora de publicar; em uso, não depende do GitHub. | Evita copiar à mão os ~60 KB de código (o catálogo é grande). Para atualizar: subir o commit e republicar apontando para o novo commit (ou usar o Supabase CLI com `supabase functions deploy`). Exige o repositório público na hora de publicar. |
| Repositório | Público | Usado na publicação das funções. Não há segredo no código: a chave da IA só existe no Supabase, e o `app/.env` só tem valores públicos. |

**Pendências que dependem de você:**

1. **Banco do Supabase:** aplicar `supabase/migrations/20261215000000_init.sql` no projeto `prato-app` (precisa da sua confirmação).
2. **Chave da IA:** colocar `ANTHROPIC_API_KEY` nos segredos das Edge Functions do Supabase (nunca no app nem no chat).
3. **Site URL do login:** em Supabase > Authentication > URL Configuration, colocar o endereço da Vercel (usado no link de "esqueci a senha").
4. **Revisão de um nutricionista** das constantes (proteína por kg, pisos de calorias, ritmos, distribuição por refeição) antes do lançamento.
5. **Licença da TACO** para uso comercial (confirmar com o NEPA/Unicamp).

### Como rodar

```bash
cd app
npm install
npx expo start          # app no celular (Expo Go) e na web
npx vitest run          # testes dos cálculos
npx tsc --noEmit        # tipos
npx expo export -p web  # build web em app/dist
```

Contas e IA já apontam para o projeto `prato-app` pelo `app/.env`. Para usar outro projeto, troque os dois valores públicos desse arquivo, aplique `supabase/migrations/` e publique as funções de `supabase/functions/`.

---

## Fontes técnicas

- [Expo SDK 58: changelog](https://expo.dev/changelog/sdk-58)
- [Expo Router SDK 58](https://expo.dev/blog/expo-router-sdk-58-even-more-native)
- [Expo + NativeWind](https://expo.dev/blog/building-high-quality-uis-with-expo-and-nativewind)
- [gluestack-ui (alternativa de componentes)](https://raw.githubusercontent.com/gluestack/gluestack-ui/HEAD/README.md)
- [Expo: usando Supabase](https://docs.expo.dev/guides/using-supabase/)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/row-level-security)
- [Supabase: quickstart com Expo](https://supabase.com/docs/guides/getting-started/quickstarts/expo-react-native)
- [Precisão de Mifflin-St Jeor e outras equações (PubMed)](https://pubmed.ncbi.nlm.nih.gov/23631843/)
- [Helms et al., 2014: preparação natural (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492)
- [Iraki et al., 2019: off-season (PubMed)](https://pubmed.ncbi.nlm.nih.gov/31247944/)
- [MacroFactor: peso de tendência](https://help.macrofactorapp.com/en/articles/278-weight-trend)
- [MacroFactor: algoritmo de gasto V3](https://macrofactor.com/expenditure-v3/)
- [Open Food Facts: licença ODbL](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/)
- [taco-api: projeto comunitário com os dados da TACO](https://taco-api.netlify.app/en/about)
- [NIH: dietas de muito baixa caloria](https://pubmed.ncbi.nlm.nih.gov/8345648/)
- [Healthline: dieta de 1.200 calorias](https://www.healthline.com/nutrition/1200-calorie-diet-review)
- [UX case study: MyFitnessPal (uxdesign.cc)](https://uxdesign.cc/ui-ux-case-study-designing-an-improved-myfitnesspal-experience-3492bbe4923c/)
- [Screens Design: Yazio](https://screensdesign.com/showcase/yazio-calorie-counter-diet)
- [Screens Design: Kalo](https://screensdesign.com/showcase/kalo-ai-calorie-tracking)
- [DEV: detalhe de UX que torna o registro por IA usável](https://dev.to/johns23424234324234/the-small-ux-detail-that-makes-ai-food-logging-feel-usable-24h6)
