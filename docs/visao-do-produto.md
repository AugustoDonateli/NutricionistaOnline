# Visão do produto (v0.1)

**Data:** 15/12/2026
**Documentos anteriores:** [pesquisa-de-viabilidade.md](pesquisa-de-viabilidade.md) · [concorrencia-e-diferenciais.md](concorrencia-e-diferenciais.md)
**Plano de vendas:** [plano-comercial.md](plano-comercial.md)

---

## 1. Decisões tomadas até aqui

| Tema | Decisão |
|---|---|
| **Público** | Adultos saudáveis (18 a 59 anos) que treinam e querem **perder gordura** ou **ganhar massa muscular**. É a maior fatia de quem frequenta academia. |
| **Fora do público** | Grupos de risco: diabetes e outras doenças crônicas (renal, hepática, cardíaca), idosos (60+), menores de 18, gestantes e lactantes, histórico de transtorno alimentar, uso de medicação para emagrecer (Ozempic, Mounjaro etc.). A triagem do cadastro **bloqueia** esses casos e indica procurar um profissional. |
| **Plataformas** | **App (iOS e Android) como prioridade** + site para computador, de preferência com **a mesma base de código**. |
| **WhatsApp** | Em aberto. Fica para depois do MVP, se fizer sentido. |
| **Nome** | Vai mudar. Não pode conter "nutricionista" ou "nutri". |
| **Posicionamento** | Chegar o mais perto possível da experiência de ter um nutricionista, **sem atravessar a linha legal** (ver [concorrencia-e-diferenciais.md §3](concorrencia-e-diferenciais.md)). |
| **Negócio** | O projeto é pensado **para vender desde o primeiro dia** (ver [plano-comercial.md](plano-comercial.md)). |
| **Imagens do montador** | Geradas **uma vez** no **Higgsfield**, como biblioteca padronizada, e depois calibradas. Não se gera uma imagem nova por pessoa: o prato de cada um é montado combinando as peças da biblioteca. |
| **Ordem de trabalho** | 1) Produto **funcional** com visual "ok" → 2) identidade visual definida juntos → 3) beta → 4) **landing page** profissional por último (ver [plano-de-desenvolvimento.md](plano-de-desenvolvimento.md)). |

---

## 2. Funcionalidade-assinatura: o Montador de Prato

### 2.1 A ideia

Na tela principal, a pessoa vê **o prato montado para ela**, em alta qualidade.

- A montagem leva em conta as metas, o que ela tem em casa (despensa) ou o que vai comprar no mercado.
- O prato é montado **peça por peça, como um quebra-cabeça**: cada alimento "cai" no prato na quantidade certa.
- É o mesmo conceito dos montadores de açaí e de pizza: você vê o copo e cada adicional entra no lugar.
- **Não é imagem gerada por IA.** São fotos reais de cada alimento, combinadas na hora. Por isso o resultado é sempre consistente, realista e fiel à porção.

### 2.2 Por que é uma ótima ideia

1. **Efeito "uau".** É o primeiro contato com o app e vira o assunto do marketing. Nenhum concorrente pesquisado tem isso.
2. **É compartilhável.** "Meu prato de hoje" no Instagram ou TikTok, com a marca do app na imagem, vira propaganda grátis.
3. **Ensina porção.** A pessoa aprende como são 150 g de arroz de verdade. Estudos mostram que fotos com várias porções ajudam a estimar quantidade, embora não sejam perfeitas.
4. **Melhora o registro por foto.** Calcular pela foto erra cerca de 1/3 das calorias. Quando o usuário fotografa a refeição, o app mostra as variações de porção do montador ("seu arroz parecia com qual destes?"). Os mesmos recursos visuais resolvem dois problemas.
5. **Protege juridicamente.** É **o usuário que monta e ajusta** o prato a partir de sugestões. Isso reforça que o app é uma ferramenta, não uma prescrição.

### 2.3 Como funciona (fluxo)

1. A IA e o algoritmo decidem **o quê e quanto**. Exemplo: arroz 120 g, feijão 80 g, frango 150 g, salada à vontade, 1 colher de azeite. A decisão usa a meta da refeição, a despensa, as preferências e o orçamento.
2. O **motor de montagem** escolhe a foto de cada alimento na porção mais próxima e encaixa cada uma em sua posição no prato, na ordem certa das camadas.
3. Os alimentos entram com animação, um de cada vez.
4. O usuário pode:
   - **tocar** em um alimento para trocá-lo (frango → ovo → patinho), com as alternativas já equivalentes em macros;
   - **arrastar** a porção para mais ou para menos; a imagem muda e as **barras de macros e calorias se atualizam na hora**;
   - ver a **medida caseira** ("4 colheres de sopa cheias de arroz, cerca de 120 g");
   - tocar em "**Segui este prato**" para registrar com um toque;
   - tocar em "**Compartilhar**" para gerar uma imagem bonita com a marca do app.

### 2.4 Como fazer sem imagem gerada por IA (camadas)

- **Biblioteca de fotos reais:**
  - cada alimento é fotografado **de cima**, com a mesma luz, o mesmo ângulo e a mesma escala, e o fundo é removido (imagem com transparência);
  - cada alimento tem **porções pesadas de verdade**, de 3 a 5 tamanhos (por exemplo, arroz com 50, 100, 150 e 200 g), para a imagem ser fiel à quantidade.
- **Recipientes:**
  - prato (almoço e jantar);
  - bowl (açaí, iogurte, aveia);
  - copo (shake, vitamina);
  - **marmita** (meal prep);
  - pão e tapioca (café da manhã e padaria).
- **Zonas e camadas:** cada recipiente tem zonas (base, proteína, leguminosa, salada, extras) e uma ordem de sobreposição. Exemplo: o feijão fica ao lado do arroz, e a salada fica por cima, na borda.
- **Pratos compostos** (strogonoff, escondidinho, lasanha, PF completo) são fotografados inteiros, como um alimento único.
- **Sombras e encaixes** padronizados para as peças parecerem parte do mesmo prato.

### 2.5 Desafios e como resolver

| Desafio | Solução |
|---|---|
| Produzir as fotos é o maior trabalho e custo | Começar com **40 a 60 alimentos** mais comuns de quem treina × 3 ou 4 porções. Fotografar com padrão fixo (mesma montagem de luz e câmera). Crescer aos poucos. |
| Direitos das fotos | Fotógrafo contratado **com cessão de direitos** por escrito. Essas fotos são patrimônio da empresa e valorizam o negócio numa venda. |
| Sobreposição feia entre alimentos | Usar zonas fixas por recipiente e limitar quantos itens entram por zona. |
| Peso das imagens no celular | Usar formatos leves (WebP ou AVIF), carregar só o necessário e guardar em cache. |
| Validar se a ideia realmente encanta | Fazer um **protótipo com 10 alimentos** e testar com amigos antes de investir na biblioteca completa. |

---

## 3. Despensa e compras: montar com o que você tem

- **Foto da geladeira ou do armário:** a IA lista os itens e o usuário confirma.
- **Cupom fiscal do mercado:** a nota fiscal ao consumidor (NFC-e) tem um **QR Code** que leva aos itens comprados e aos **preços pagos**. Lendo esse QR, o app:
  - **abastece a despensa** automaticamente;
  - coleta **preços reais** para calcular o custo da dieta, o que resolve a falta de uma API de preços.
  - A leitura do QR precisa ser **validada tecnicamente**, porque o formato varia por estado.
- **Lista manual** com busca e código de barras.
- **"O que faço com o que tenho?"** O montador usa primeiro o que já está na despensa.
- **Lista de compras da semana** gerada pelo cardápio, com custo estimado e trocas mais baratas.
- **Baixa automática:** quando o usuário toca em "segui este prato", os ingredientes saem da despensa.

---

## 4. Funcionalidades: o que copiar e o que é nosso

| Funcionalidade | Origem | Fase |
|---|---|---|
| Cadastro com metas + **triagem de risco** | Padrão do mercado + nossa triagem rígida | MVP |
| Metas adaptativas semanais, **explicadas** | Ideia do MacroFactor e do RP, melhorada | MVP |
| Metas para dia de treino e de descanso, proteína por refeição | Ideia do RP | MVP |
| **Montador de Prato** | **Nosso (assinatura do produto)** | MVP (versão com 40 a 60 alimentos) |
| Cardápio do dia e da semana (sugestões editáveis) | Fitia e Eat This Much, melhorado | MVP |
| **"Segui este prato"** (registro por exceção) | **Nosso** | MVP |
| Registro por texto e foto com IA + confirmação de porção pelo montador | Cal AI e Fitia, **melhorado** | MVP |
| Código de barras **grátis** | MyFitnessPal (que cobra por ele) | MVP |
| Coach de IA que conhece o seu dia | Fitia, melhorado | MVP (básico) |
| Progresso: peso com tendência, medidas, fotos | Padrão do mercado | MVP |
| Despensa por foto + **cupom fiscal (QR NFC-e)** | **Nosso** | V2 |
| Lista de compras com custo, modo econômico, marmita da semana | Eat This Much, **adaptado ao Brasil** | V2 |
| Modo restaurante por quilo, leitor de cardápio e de rótulo | **Nosso** | V2 |
| Micro-lições (fome, fim de semana, churrasco) | Ideia do Noom, mais leve | V2 |
| Integração com Apple Saúde e Health Connect (peso, treinos) | Padrão do mercado | V2 |
| Social: desafios entre amigos, grupos da academia, compartilhar prato | **Nosso foco em grupos de amigos e academia** | V2 |
| Plano com nutricionista parceiro (teleconsulta + painel com dados reais) | Smart Fit Nutri e Vitat, melhorado | V3 |
| Painel B2B para academias e personal trainers | **Nosso** | V3 |
| WhatsApp (registro e lembretes) | Em aberto | Talvez V3 |

---

## 5. Ideias para o futuro (banco de ideias)

- **Marmitas parceiras:** "peça a marmita do seu plano" com marmiteiros fit da cidade, com receita dividida.
- **Mercado com um toque:** mandar a lista de compras para supermercados ou apps de entrega, se houver parceria ou API disponível.
- **Balanças inteligentes:** importar peso e bioimpedância de balanças populares via Apple Saúde ou Health Connect.
- **Receitas em vídeo curto** para cada prato do montador.
- **Modo "evento":** planejar o churrasco de domingo ou uma festa sem culpa, compensando ao longo da semana.
- **Desafios de academia:** a academia parceira cria um desafio de 30 dias para os alunos.
- **Expansão para a América Latina** (espanhol), o caminho inverso do Fitia.
- **Trilha para usuários de "canetas" (GLP-1) com nutricionista**, só no plano com profissional.
- **Personal trainer no app:** o personal acompanha a consistência do aluno, sem prescrever dieta.

---

## 6. Triagem e regras de segurança (obrigatórias desde o MVP)

- A triagem do cadastro bloqueia: menores de 18, pessoas com 60 anos ou mais, gestantes e lactantes, doenças crônicas, histórico de transtorno alimentar, uso de medicação para emagrecer e IMC abaixo de 18,5 com objetivo de perder peso.
- O algoritmo tem **pisos de calorias** e **limites de velocidade** de perda e ganho de peso.
- A IA detecta sinais de transtorno alimentar e pedidos extremos. Nesses casos, para de dar metas e indica ajuda.
- Linguagem do produto: "sugestão", "suas metas", "monte seu prato". **Nunca** "prescrição", "consulta", "diagnóstico" ou "nutricionista".
- Um **nutricionista responsável técnico** valida as regras do algoritmo, o banco de alimentos e o conteúdo.

---

## 7. Plataforma técnica (recomendação preliminar)

- **Uma base de código para iOS, Android e web.** Exemplo: React Native com Expo, que gera os apps e também o site. Isso reduz custo e tempo, que é essencial num projeto pequeno.
- O **Montador de Prato** é feito com camadas de imagens e animações nativas. Ele não depende de gerar imagem com IA, então é barato de rodar.
- Backend, banco de dados, escolha dos modelos de IA e custo de IA por usuário serão decididos no **documento de arquitetura** (próxima etapa).

---

## Fontes desta etapa

- [Estudo sobre fotos de porções como apoio à estimativa (Nelson et al., British Journal of Nutrition)](https://cambridge.org/core/journals/british-journal-of-nutrition/article/food-photography-ii-use-of-food-photographs-for-estimating-portion-size-and-the-nutrient-content-of-meals/ADD7A1BF0D599DAC908DD6E2D4AE40B9)
- [Precisão de porção com imagens versus descrições textuais (PubMed)](https://pubmed.ncbi.nlm.nih.gov/33761165/)
- [Modelo de loja de açaí com montador ao vivo (Manus)](https://manus.im/pt-br/marketplace/templates/acai-shop-ordering)
- [Olhar Digital: notas fiscais eletrônicas e o app Menor Preço](https://olhardigital.com.br/2025/08/03/dicas-e-tutoriais/quer-economizar-na-farmacia-e-supermercado-conheca-o-app-menor-preco-brasil/)
- Demais fontes: ver os documentos anteriores.
