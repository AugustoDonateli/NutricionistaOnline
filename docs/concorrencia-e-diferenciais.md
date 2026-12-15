# Concorrência, diferenciais e primeira estrutura do site

**Data:** 15/12/2026
**Continuação de:** [pesquisa-de-viabilidade.md](pesquisa-de-viabilidade.md)

Objetivo deste documento:

1. Mapear o que cada concorrente tem e do que os usuários reclamam.
2. Decidir o que **copiar**, o que **melhorar** e o que fazer de **diferente**.
3. Definir até onde podemos ir dentro da lei.
4. Rascunhar a estrutura do site, com a IA dentro do produto.

---

## 1. Raio-X da concorrência

### 1.1 Internacionais (presentes no Brasil)

| App | O que tem de melhor | Pontos fracos / reclamações | Preço (referência) |
|---|---|---|---|
| **Fitia** | Plano alimentar com IA, receitas, lista de compras, registro por foto, voz e texto, chat "Fitia Coach". Diz ter mais de 10 milhões de usuários e nota 4,9, e afirma que nutricionistas revisam o banco de alimentos. | A IA fica só no premium. Não há supervisão humana: a própria empresa avisa que o conteúdo de IA pode ter erros. Analistas questionam se uma orientação 100% IA vale o preço. | Básico grátis; nos EUA, US$ 19,99/mês ou US$ 59,99/ano |
| **MyFitnessPal** (+ Cal AI) | Maior banco de alimentos, código de barras, integrações. Comprou o Cal AI (calorias por foto). | Colocou o **leitor de código de barras atrás do paywall** em 2022, a reclamação mais citada. O banco é colaborativo e cheio de erros: o mesmo produto aparece com valores diferentes. Tem anúncios no plano grátis. | US$ 19,99/mês ou US$ 79,99/ano (Premium) |
| **Cal AI** e similares (calorias por foto) | Registro em segundos por foto. | Um estudo do NIH com 102 refeições pesadas (preliminar, NUTRITION 2026) mostrou que os apps **subestimam cerca de 1/3 das calorias**: de 250 a 345 kcal a menos **por refeição**, com a gordura subestimada em cerca de 30 g. | Assinatura |
| **MacroFactor** | **Algoritmo adaptativo**: recalcula o gasto calórico toda semana pelo peso real e pela ingestão. Registro rápido, sem anúncios, modos "colaborativo" e "coach". | Não tem plano grátis. Não registra por foto com IA. Não monta cardápio. Cobra em dólar. | US$ 11,99/mês ou US$ 71,99/ano |
| **Eat This Much** | **Gera o cardápio da semana sozinho** a partir das metas, preferências, orçamento e agenda. A lista de compras se atualiza quando você troca uma refeição, e há controle de despensa. | Pensado para o mercado americano (Instacart), não para a comida e os preços do Brasil. | Freemium |
| **RP Diet Coach** | Feito para quem treina: metas **refeição por refeição**, dias de treino e de descanso, horário das refeições em volta do treino, revisão semanal com ajuste. | É rígido e trabalhoso; uma análise independente deu nota 3/5. | Cerca de US$ 19,99/mês |
| **Noom** | Abordagem de **psicologia comportamental** (TCC, alimentos "semáforo"), com lições diárias. | É caro, e os estudos são financiados pela própria empresa. No ensaio deles, a perda média foi de 4% do peso em 68 semanas. | Cerca de US$ 70/mês |

### 1.2 Brasileiros

| Player | Modelo | Observação |
|---|---|---|
| **Smart Fit Nutri (N2B)** | Questionário → **plano feito por nutricionistas**, chat com nutricionista, vídeos, bioimpedância (Smart Fit Body) e teleconsulta em alguns pacotes. Aberto a qualquer pessoa com mais de 18 anos. | **É o concorrente mais perigoso**: tem a maior rede de academias do país como canal de venda. Mas o modelo "formulário → plano sem consulta" é exatamente o que o guia de fiscalização do CFN aponta como possível infração ética. |
| **Tecnonutri / Vitat** | Diário alimentar + chat com nutricionista (Tecnonutri); plano mensal com consulta online por cerca de R$ 249,90 (Vitat Cuida). | Modelo híbrido app + nutricionista. |
| **Wellhub e TotalPass** | Incluem MyFitnessPal, Tecnonutri, Vitat, Lifesum, Fastic e Nutrium nos planos corporativos. | **Para quem tem o benefício da empresa, vários concorrentes saem "de graça".** Entrar no Wellhub ou TotalPass como parceiro é um canal possível. |
| **ChatGPT / Gemini** | Montam uma dieta de graça. | Não acompanham, não lembram da semana passada e não ajustam nada sozinhos. |
| **Startups no WhatsApp** | Diários e coaches de saúde via WhatsApp: SuperDash e um coach de remissão com análise de foto do prato (estudo de caso da ManyChat, que alega +50% de adesão; a fonte é promocional). | Ninguém dominante encontrado em nutrição para quem treina. |

### 1.3 Padrões que se repetem

- **O registro cansa.** Em estudos, as pessoas param de registrar a dieta após uma **mediana de 10 semanas**; para atividade física, são 19,5 semanas. Em ensaios de 24 semanas, **menos da metade ainda registrava após a 10ª semana**. **É o problema número 1 de todos esses apps.**
- **Foto sozinha erra muito**, cerca de 1/3 das calorias.
- **Bancos de alimentos colaborativos são imprecisos**, e quase todos são pensados para o mercado americano.
- **Paywall no básico e dificuldade de cancelar** geram ódio e reclamações no Reclame Aqui. São comuns no setor fitness: renovação automática depois do teste grátis e cancelamento escondido.
- **Ninguém junta tudo o que quem treina no Brasil precisa:**
  - ajuste adaptativo de metas;
  - comida e porções brasileiras;
  - orçamento;
  - rotina de treino;
  - registro sem esforço.

---

## 2. Copiar, melhorar, diferenciar

### 2.1 O que copiar (é o mínimo para ser levado a sério)

- Banco de alimentos confiável e **leitor de código de barras grátis**. O paywall do MyFitnessPal é a reclamação número 1.
- Registro por foto, voz e texto (padrão Fitia e Cal AI).
- Cardápio semanal automático com lista de compras (padrão Eat This Much e Fitia).
- Metas que se ajustam toda semana pelo peso real (padrão MacroFactor e RP).
- Metas por dia de treino e de descanso, e proteína distribuída nas refeições (padrão RP).
- Zero anúncios e cancelamento fácil, em um clique.

### 2.2 O que melhorar

| Recurso dos concorrentes | Nossa versão melhorada |
|---|---|
| Foto → calorias (erra cerca de 1/3) | Foto **+ 1 pergunta rápida de porção** em **medidas caseiras brasileiras** (concha de feijão, escumadeira de arroz, colher de servir) e aprendizado com as correções do próprio usuário. |
| Cardápio genérico | Cardápio com **comida brasileira real** (arroz e feijão, PF, marmita, padaria, tapioca, cuscuz, conforme a região) e **custo estimado por dia e por semana**. |
| Lista de compras | Lista de compras **com estimativa de gasto** e um modo **"marmita da semana"** (meal prep de domingo). |
| Algoritmo adaptativo "caixa-preta" | Algoritmo adaptativo **explicado em português simples**: "seu peso caiu 0,2 kg esta semana, abaixo do esperado; sugiro reduzir 100 kcal. Aceita?". O usuário decide. |
| Coach de IA genérico | Coach de IA que **conhece seus dados**: meta, o que você comeu hoje, treino do dia, orçamento. Responde perguntas como "Posso comer açaí agora?" com base no seu dia. |
| Lições de psicologia caras (Noom) | Micro-lições de 1 minuto, práticas e grátis: fome, fim de semana, churrasco, festa, ansiedade. |

### 2.3 O que nos torna **diferentes**: proposta de 6 diferenciais

1. **Registro por exceção ("segui o plano").**
   - O usuário não registra tudo: ele confirma com **um toque** que seguiu a refeição sugerida e só registra o que mudou.
   - Isso ataca de frente o problema número 1 do setor, o cansaço de registrar.
   - Na pesquisa, nenhum concorrente tem isso como conceito central.

2. **Modo "restaurante por quilo".**
   - É uma particularidade brasileira: o **peso do prato vem impresso na comanda**.
   - O usuário manda foto do prato + o peso, e a IA divide os gramas entre os alimentos visíveis. A estimativa fica muito mais precisa que foto sozinha.
   - Comer fora representa **32,8% do gasto com alimentação** das famílias (33,9% nas cidades), segundo a POF/IBGE.

3. **WhatsApp como canal de registro e lembretes.**
   - O WhatsApp está em **99% dos smartphones** brasileiros.
   - O usuário manda "almocei um PF de frango" ou uma foto, e o registro está feito sem abrir app nenhum.
   - O site/app fica para planejar e ver o progresso; o WhatsApp é para o dia a dia.

4. **Dieta que cabe no bolso.**
   - Custo estimado do cardápio, troca automática por opções mais baratas ("frango no lugar de patinho economiza R$ X por semana") e um modo econômico.
   - Nenhum concorrente encontrado trabalha custo com preços brasileiros.

5. **Feito para quem treina, de verdade.**
   - Modos bulking, cutting e recomposição.
   - Metas diferentes em dia de treino e de descanso.
   - Pré e pós-treino; proteína por refeição (de 20 a 40 g).
   - Pausas de dieta e periodização.
   - Integração com Apple Saúde e Health Connect para puxar treinos e peso.

6. **Ponte com profissionais, em vez de briga com eles.**
   - Um plano premium com **nutricionista parceiro em teleconsulta síncrona**, como manda a Res. CFN 760/2023.
   - O nutricionista recebe um **painel com os dados reais de adesão** do cliente, coisa que ele nunca tem no consultório.
   - Isso transforma a categoria de ameaça em canal de vendas e dá legitimidade ao produto.

**Oportunidades a avaliar depois:**

- **Usuários de "canetas" (Ozempic, Mounjaro):**
  - cerca de 5,5% dos brasileiros usam (Euromonitor);
  - até 1/3 do peso perdido pode ser massa muscular, então precisam de proteína e musculação;
  - é um público enorme e crescente;
  - mas é grupo de risco, então só faz sentido **com nutricionista** (plano premium).
- **B2B com academias pequenas e médias:**
  - elas não têm o Smart Fit Nutri para oferecer;
  - podem dar nosso app como benefício "da academia" (white-label) para reduzir a evasão de 40% a 60% ao ano.
- **Personal trainers:**
  - o MFIT Personal tem de 1 a 5 milhões de instalações (estimativas de terceiros);
  - personal também não pode prescrever dieta, então nossa ferramenta permite que ele ofereça suporte nutricional ao aluno sem invadir a área do nutricionista.

---

## 3. Até onde podemos ir dentro da lei

> Isto não é parecer jurídico. A proposta é operar **no limite do que é permitido, sem atravessar a linha**, para validar com advogado de direito da saúde.

A lógica, segundo o guia de fiscalização do CFN de nov/2026:

- **criar e operar um app não é atividade privativa do nutricionista;**
- é infração quando "leigos" exercem as atividades privativas, principalmente a **prescrição dietética individualizada** e a **prescrição de suplementos** (Lei 8.234/1991, art. 3º e art. 4º, VII);
- apps em que **o próprio usuário monta sua dieta** ficam fora da área que o CFN regulamenta.

### Verde: pode fazer

- Calculadoras com fórmulas **transparentes** (TMB, gasto calórico, proteína por kg), com o usuário vendo e podendo editar as metas.
- Diário alimentar, registro, gráficos, tendência de peso.
- Ajuste adaptativo **sugerido**, que o usuário aceita ou não.
- Cardápios-**sugestão** montados a partir das metas que o usuário definiu, sempre editáveis ("monte seu cardápio", "sugestões para você").
- Conteúdo educativo baseado em fontes públicas: o **Guia Alimentar para a População Brasileira** (Ministério da Saúde), posicionamentos científicos (ISSN etc.) e a classificação NOVA.
- Coach de IA para dúvidas gerais e uso do app, com limites (abaixo).

### Amarelo: pode, com cuidado na forma

- Cardápio semanal automático. Deve aparecer como **sugestão editável baseada nas suas metas**, nunca como "sua dieta prescrita".
- Informação sobre suplementos. Pode ser **educativa e geral** ("o que a ciência diz sobre creatina"), nunca "tome X g por dia" individualizado.
- Termos de uso no estilo do Fitia, que exige consultar um profissional antes de seguir um plano em caso de gravidez, amamentação, uso de medicamentos, alergia alimentar ou doença crônica. O nosso deve ir além e **bloquear de verdade** esses casos.

### Vermelho: não fazer

- Usar "nutricionista", "consulta", "prescrição", "diagnóstico" ou "nutri virtual" para o produto automático.
- Atender grupos de risco com plano automático: diabetes, doença renal, gestantes, menores de 18 anos, histórico de transtorno alimentar, usuários de GLP-1. Esses casos vão para a **triagem → nutricionista parceiro**.
- Prometer resultados ("perca 10 kg em 30 dias") ou usar "antes e depois" gerado por IA.
- Pôr um nutricionista para **"assinar" em lote** o que a IA gerou a partir de formulário, sem consulta. O guia do CFN aponta isso como possível infração ética.
- Metas extremas: o sistema deve impor pisos de calorias e limites de velocidade de perda de peso.

### Proteções obrigatórias

- **Nutricionista responsável técnico** pelas regras do algoritmo, pelo banco de alimentos e pelo conteúdo. É o que o guia do CFN considera "pertinente".
- **LGPD:** consentimento destacado para dados de saúde, criptografia e cuidado com o que é enviado a APIs de IA.
- **Triagem de segurança** no cadastro e **detecção de sinais de transtorno alimentar** nas conversas com a IA. Nesses casos, a IA para de dar metas e indica ajuda profissional.

---

## 4. A IA dentro do site: onde ela agrega

| Uso da IA | O que faz | Por que importa |
|---|---|---|
| **Registro inteligente** | Entende texto livre ("comi 2 pães com ovo"), voz, foto, foto + peso do quilo, foto de rótulo. | Acaba com a fricção do registro, a causa número 1 de abandono. |
| **Montador de cardápio** | Gera sugestões da semana com as metas, preferências, orçamento, região e o que tem na geladeira (foto). | É a "dieta personalizada", mas na forma de sugestão editável. |
| **Trocas instantâneas** | "Não tenho frango" → 3 trocas equivalentes em macros e preço. | Manter a dieta na vida real. |
| **Coach no bolso** | Chat que conhece o seu dia e responde dúvidas, ajuda em restaurante (foto do cardápio → melhores opções) e planeja o fim de semana. | Substitui a "dúvida do dia a dia" que hoje exige o WhatsApp do nutricionista. |
| **Check-in semanal** | Resume a semana, explica o ajuste sugerido e celebra conquistas. | Retenção e adesão. |
| **Leitor de rótulos** | Foto do rótulo → macros + alerta de ultraprocessado (NOVA). | Educação + registro. |
| **Guarda-costas** | Detecta pedidos perigosos (dietas extremas, sinais de transtorno alimentar) e redireciona. | Segurança e proteção legal. |

A escolha de modelos de IA, a estimativa de custo por usuário e os limites de uso ficam para a fase de arquitetura.

---

## 5. Primeiro rascunho da estrutura do site

**Formato sugerido:** **site responsivo instalável (PWA)** + **WhatsApp**.

- Começar sem app nativo evita a taxa de 15% a 30% das lojas sobre assinaturas e acelera o lançamento.
- Dá para virar app nativo depois.

### Área pública (marketing)

- Página inicial: proposta de valor, como funciona, depoimentos (reais) e chamada para começar grátis.
- Como funciona.
- Planos e preços.
- Blog / Aprenda: conteúdo para busca no Google ("quanto de proteína para hipertrofia", "marmita fitness barata").
- Calculadoras grátis (gasto calórico, proteína). É uma isca para atrair usuários.
- Quem somos, com o nutricionista responsável técnico.
- Termos de uso, privacidade (LGPD) e aviso de segurança.

### Área logada (o produto)

1. **Onboarding + triagem:**
   - objetivo;
   - dados corporais;
   - rotina e horários;
   - treino (tipo, dias, horário);
   - preferências e restrições;
   - orçamento;
   - região;
   - triagem de risco.
2. **Hoje** (tela principal):
   - metas do dia (treino ou descanso);
   - refeições sugeridas com botão "segui";
   - registro rápido;
   - quanto falta de proteína e calorias.
3. **Cardápio da semana:**
   - sugestões editáveis e trocas;
   - modo marmita;
   - lista de compras com custo estimado.
4. **Registrar:** texto, voz, foto, código de barras, restaurante por quilo, "segui o plano".
5. **Progresso:**
   - peso com linha de tendência;
   - medidas e fotos;
   - check-in semanal com ajuste sugerido.
6. **Coach (IA):** chat contextual.
7. **Aprender:** micro-lições.
8. **Profissional** (premium): agendar teleconsulta, chat com o nutricionista parceiro.
9. **Conta:** assinatura, cancelamento em 1 clique, exportar e apagar meus dados (LGPD), integrações (Apple Saúde / Health Connect, WhatsApp).

### Canais e painéis internos

- **Bot de WhatsApp:** registro, lembretes e resumo do dia.
- **Painel do nutricionista parceiro:** agenda, dados de adesão do cliente, notas.
- **Painel B2B** (academia ou personal): alunos ativos e engajamento agregado, sem expor dados sensíveis individuais sem consentimento.
- **Admin:** banco de alimentos, regras do algoritmo (validadas pelo responsável técnico), conteúdo, métricas.

### Ordem de construção sugerida

- **MVP:** onboarding + triagem → metas adaptativas → "Hoje" com cardápio sugerido e "segui o plano" → registro por texto e foto com IA → check-in semanal → coach de IA básico.
- **Versão 2:** WhatsApp, modo restaurante por quilo, lista de compras com custo, código de barras.
- **Versão 3:** plano premium com nutricionistas, painel B2B para academias e personais, integrações de saúde.

---

## 6. Decisões em aberto

1. **Nome e marca** (sem "nutricionista"). É preciso checar disponibilidade no INPI e de domínio.
2. **Banco de alimentos:**
   - a TBCA (USP) é grátis para consulta, mas exige **licença paga** para uso em outra ferramenta;
   - a TACO (Unicamp) tem termos de licença a confirmar;
   - também há dados de rótulos.
3. **Fonte de preços** para o custo da dieta. Não há API aberta clara dos apps estaduais de nota fiscal (Menor Preço etc.). Começar com uma tabela própria de preços médios por região é uma opção.
4. **Modelo de cobrança:** freemium com limite de uso de IA, teste grátis **sem** renovação escondida, preço a testar.
5. **Público inicial:** só quem treina (nicho forte) ou também quem quer emagrecer em geral (maior, mais concorrido).

---

## 7. Fontes

**Concorrentes**
- [Fitia na App Store](https://apps.apple.com/us/app/fitia-calorie-counter-diet/id1448277011)
- [Análise do Fitia (Garage Gym Reviews)](https://www.garagegymreviews.com/fitia-app-review)
- [Análise do Fitia (BarBend)](https://barbend.com/fitia-app-review/)
- [Fitia: termos e condições (PT)](https://fitia.app/pt/termos-e-condicoes/)
- [Digital Trends: MyFitnessPal coloca o leitor de código de barras no premium](https://digitaltrends.com/phones/myfitnesspal-barcode-scanning-not-free-premium-subscription)
- [Unstar: análise de reclamações do MyFitnessPal (2026)](https://unstar.app/blog/is-myfitnesspal-premium-worth-it-paywall-app-reviews-2026)
- [Comunidade MyFitnessPal: leitor de código de barras sem premium](https://community.myfitnesspal.com/en/discussion/comment/48824873)
- [Healio: apps de foto subestimam calorias em 33%](https://www.healio.com/news/primary-care/20260804/ai-photobased-calorietracking-tools-underestimate-them-by-33)
- [ScienceDaily: estudo dos apps de calorias por foto (2026)](https://sciencedaily.com/releases/2026/07/260726015237.htm)
- [HealthDay: NIH testa 4 apps de foto](https://www.healthday.com/health-news/nutrition/how-accurate-are-photo-based-calorie-apps-4-are-put-to-the-test)
- [MacroFactor: precisão do algoritmo](https://macrofactor.com/algorithm-accuracy/)
- [MacroFactor: velocidade de registro](https://macrofactor.com/fastest-food-logger-2025/)
- [Outlift: análise do MacroFactor](https://outlift.com/macrofactor-review/)
- [Eat This Much: planejamento com lista de compras](https://www.eatthismuch.com/meal-planning-with-grocery-list)
- [RP Diet Coach na App Store](https://apps.apple.com/ca/app/rp-diet-coach/id1330041267)
- [Feastgood: análise do RP Diet App](https://feastgood.com/?p=11305)
- [Noom: ensaio clínico](https://www.noom.com/in-the-news/noom-members-kept-losing-weight-a-full-year-after-the-program-ended-largest-ever-noom-randomized-clinical-trial-shows/)
- [Healthline: análise do Noom](https://healthline.com/nutrition/noom-diet-review)
- [Termos do Smart Fit Nutri by N2B](https://www.lawinsider.com/pt/contracts/aN8BPyXRujG)
- [Saúde Business: N2B e nutrição digital](https://www.saudebusiness.com/artigos/n2b-oferece-nutrio-de-qualidade-por-meio-de-atendimento-digital/)
- [Meio & Mensagem: Smart Fit como hub de serviços fitness](https://www.meioemensagem.com.br/marketing/hub-de-servicos-fitness-o-proximo-capitulo-da-smart-fit)
- [Canaltech: apps disponíveis no Wellhub](https://canaltech.com.br/apps/exercicios-dieta-meditacao-e-mais-veja-os-apps-disponiveis-no-wellhub/)
- [Wellhub: novos parceiros Nutrium Care e Vitat](https://wellhub.com/pt-br/blog/press-releases/gympass-anuncia-novos-parceiros-digitais-nutrium-care-e-vitat/)
- [ManyChat: coach de saúde com IA no WhatsApp](https://manychat.com/blog/success-stories/5-steps-to-remission/)
- [Startups.com.br: diário inteligente no WhatsApp](https://startups.com.br/negocios/founder-veterano-aposta-em-bem-estar-com-diario-inteligente-no-whatsapp/)
- [MFIT Personal (AppGoblin)](https://appgoblin.info/apps/app.mfit.personal)
- [Reclame Aqui: exemplo de cobrança após cancelamento (Fitcal)](https://www.reclameaqui.com.br/fitcal/cobranca-indevida-e-dificuldade-de-cancelamento-de-assinatura-com-suporte-ineficiente__ttGPvzaXtDAvsNU/)

**Comportamento, Brasil e mercado**
- [Estudo sobre o declínio do automonitoramento (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6856872)
- [Automonitoramento digital por tipo de registro (PMC)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7156825/)
- [IBGE: comer fora consome 1/3 das despesas com alimentação](https://agenciadenoticias.ibge.gov.br/agencia-noticias/25607-comer-fora-de-casa-consome-um-terco-das-despesas-das-familias-com-alimentacao.html)
- [Hardware.com.br: WhatsApp em 99% dos celulares](https://www.hardware.com.br/?p=185389)
- [Mobile Time: Super Panorama do WhatsApp (2026)](https://www.mobiletime.com.br/noticias/09/06/2026/whatsapp-super-panorama/)
- [Bloomberg Línea: uso de canetas emagrecedoras no Brasil](https://www.bloomberglinea.com.br/negocios/uso-de-canetas-emagrecedoras-no-brasil-supera-media-global-e-muda-cesta-de-consumo/?outputType=amp)
- [Estado de Minas: canetas e perda muscular](https://www.em.com.br/bem-viver/2026/05/7430673-canetas-emagrecedoras-podem-causar-efeito-rebote-com-perda-muscular-severa.html)
- [Agência FAPESP: TBCA como ecossistema digital](https://agencia.fapesp.br/tabela-brasileira-de-composicao-de-alimentos-se-transforma-em-ecossistema-digital-de-pesquisa/59305)
- [Jornal da USP: app da TBCA](https://jornal.usp.br/?p=268561)
- [Olhar Digital: app Menor Preço Brasil](https://olhardigital.com.br/2025/08/03/dicas-e-tutoriais/quer-economizar-na-farmacia-e-supermercado-conheca-o-app-menor-preco-brasil/)
- [SciELO: classificação NOVA](https://www.scielo.br/j/rbepid/a/YMWL7H4pxvswkJSsb8qYtGQ/)
- [Idec: Guia Alimentar](https://idec.org.br/dicas-e-direitos/guia-alimentar-alimentacao-saudavel)

**Regulação:** ver as fontes de [pesquisa-de-viabilidade.md](pesquisa-de-viabilidade.md), seção 8, em especial o [guia de fiscalização do CFN para aplicativos](https://cfn.org.br/wp-content/uploads/2026/11/GUIA-PARA-FISCALIZACAO-Clinicas-de-Emagracimento-e-Aplicativos-de-Nutricao_compressed.pdf).

**Limitações:**
- Preços em dólar são de análises de terceiros e podem ter mudado.
- Não encontrei o preço atual do Smart Fit Nutri em reais.
- O estudo do NIH sobre foto é preliminar (apresentado em congresso).
- Ausência de um recurso nos concorrentes ("nenhum concorrente encontrado faz X") significa que não achei na pesquisa, não que seja garantido que não existe.
