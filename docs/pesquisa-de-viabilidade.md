# Pesquisa de viabilidade: site de dieta personalizada para quem treina

**Data:** 15/12/2026
**Pergunta:** vale a pena construir um site que cria e mantém dietas personalizadas para praticantes de academia, sem precisar de um nutricionista?

> Aviso: isto é uma pesquisa de mercado, não um parecer jurídico. Antes de lançar qualquer coisa, valide a parte regulatória (seção 3) com um advogado da área de direito da saúde.

---

## 0. Resumo e veredito

**O problema é real e grande.** Uma consulta com nutricionista custa entre R$ 150 e R$ 500, e o valor mínimo de referência da categoria é R$ 202. O acompanhamento mensal fica em torno de R$ 150 a R$ 250. Isso costuma ser mais caro que a mensalidade da própria academia. Além disso, 62,6% dos adultos das capitais têm excesso de peso, e o setor fitness cresce rápido.

**Mas o gargalo real não é "montar a dieta", é *manter* a dieta.** A adesão cai com o tempo em todos os estudos: de 81% no 1º mês para 57% no 24º mês no estudo DIRECT. Mesmo pessoas com plano feito por nutricionista abandonam. Quem resolver a adesão resolve o problema de verdade.

**O ramo *não* é pouco explorado, e esse é o ponto mais importante a corrigir na premissa.** Já existem:

- apps de IA que geram plano alimentar em português (Fitia);
- gigantes como o MyFitnessPal, que comprou o Cal AI, um app com receita estimada entre US$ 30 e 50 milhões por ano;
- apps brasileiros como o Tecnonutri/Vitat;
- plataformas de nutricionista online;
- o ChatGPT e o Gemini, que montam uma dieta de graça.

"Gerar uma dieta" já virou commodity.

**Existe uma barreira legal séria contra a proposta "sem nutricionista".** No Brasil, a prescrição dietética individualizada é **atividade privativa do nutricionista** (Lei 8.234/1991). Em novembro de 2026 o Conselho Federal de Nutricionistas (CFN) publicou um guia de fiscalização **específico para aplicativos de nutrição**. O guia diz que o "uso indiscriminado de aplicativos para prescrição alimentar" deve "ser combatido". Até o nome "NutricionistaOnline" é um risco.

### Veredito

**Vale a pena, mas não no formato original.** Como "nutricionista substituto que gera dietas", o projeto entra num mercado saturado, compete com ferramentas grátis e fica exposto a ação do CFN. Ele se torna viável com outro posicionamento:

1. **Ferramenta de autogestão e adesão para quem treina**, não "prescrição". O foco é ajustar metas toda semana conforme a evolução real, adaptar a dieta à rotina e ao bolso brasileiros, e dar trocas rápidas e acompanhamento.
2. **Nutricionista dentro do negócio**, como responsável técnico pelas regras do algoritmo e pelo conteúdo. Opcionalmente, um plano premium com teleconsulta real.
3. **Validar demanda e disposição a pagar antes de escrever código** (seção 7).

---

## 1. O problema existe?

### 1.1 Custo do nutricionista

| Item | Valor | Fonte |
|---|---|---|
| Consulta particular, mínimo de referência (FNN 2025) | R$ 202,16 (2 USN; 1 USN = R$ 101,08) | Nutritotal / FNN |
| Consulta por convênio, mínimo de referência (FNN 2025) | R$ 101,08 | Nutritotal / FNN |
| Faixa de mercado por consulta (2026) | R$ 150 a R$ 500 | meutudo, Cronoshare |
| Nutricionista esportivo | a partir de R$ 150, pode passar de R$ 500 | Cronoshare |
| Plano mensal em plataforma (Vitat, com 1 consulta online) | R$ 249,90/mês | Vitat |
| Pacote de acompanhamento online por 3 meses | cerca de R$ 500 (≈ R$ 167/mês) | Asaas (oferta individual) |

**Conclusão:** quem quer acompanhamento contínuo gasta, na prática, de R$ 150 a R$ 250 por mês. A dor de custo que você sentiu é confirmada pelos dados.

### 1.2 Tempo, deslocamento e várias sessões

A teleconsulta já é permitida (Resolução CFN 760/2023) e plataformas online existem. O deslocamento é, portanto, um problema parcialmente resolvido. O que continua caro é o **acompanhamento contínuo**: retornos, ajustes e dúvidas do dia a dia.

### 1.3 Adesão: o gargalo real

- No estudo **DIRECT**, um ensaio de 2 anos, a adesão caiu de **81% no 1º mês para 57% no 24º mês**. A perda de peso nos primeiros 6 meses foi o principal preditor do sucesso no longo prazo.
- No estudo **A TO Z**, a adesão se correlacionou com a perda de peso **dentro de cada tipo de dieta**. Os autores concluíram que estratégias de adesão podem importar mais que a composição de macronutrientes.
- Uma meta-análise de 27 estudos encontrou **adesão média de 60,5%**.
- Num estudo brasileiro sobre abandono de tratamento nutricional, os principais motivos foram **baixa adesão e falta de tempo**, ou seja, a dificuldade de encaixar o plano na rotina.
- Num estudo com mulheres praticantes de atividade física, **todas** já tinham abandonado algum plano alimentar, **inclusive os feitos por nutricionistas**.
- Dietas muito restritivas tendem a gerar comportamento rígido e sofrimento emocional (Unesp/Unifal, 1.200 voluntários).

**Conclusão:** "ter a dieta" não é suficiente. As pessoas falham em **manter** a dieta. É aí que mora a oportunidade.

### 1.4 Tamanho do público

- **Academias no Brasil:** de 41,3 mil (Health & Fitness Association, 2025) a 62,7 mil estabelecimentos ativos (Panorama Setorial Fitness Brasil 2025, contra 22,6 mil em 2015). O Brasil está entre os 2 ou 3 países com mais academias do mundo.
- **Clientes:** cerca de **9,6 milhões** (4,6% da população; na Suécia são 21,6%). Ainda há muito espaço para crescer.
- **Evasão das academias:** de 40% a 60% ao ano (ACAD Brasil). A retenção virou prioridade das redes, e isso abre uma porta para vender o produto *para academias* (B2B).
- **Excesso de peso:** 62,6% dos adultos das capitais; obesidade em 25,7% (Vigitel 2006–2024).
- **Uso de IA para saúde:** 7 em cada 10 brasileiros consultaram IA sobre saúde no último ano (Olá Doutor, n = 500), e 55% segundo a Doctoralia. As pessoas **já estão** pedindo dieta ao ChatGPT.

---

## 2. "Ramo pouco explorado"? Não. Panorama da concorrência

| Concorrente | O que faz | Observação |
|---|---|---|
| **ChatGPT / Gemini** | Montam dieta de graça, por conversa | Principal "concorrente invisível". Fracos em acompanhamento, ajuste e contexto. Nutricionistas apontam erros e cardápios repetitivos. |
| **Fitia** | App de nutrição com IA: plano alimentar, receitas, foto → calorias e o "Fitia Coach" (chat) | Em português, freemium com assinatura premium. Usa modelos da Google, OpenAI e Anthropic. É o concorrente mais próximo da sua ideia. |
| **MyFitnessPal + Cal AI** | Contador de calorias líder e app de calorias por foto | O MyFitnessPal comprou o Cal AI (cerca de 15 milhões de downloads, receita estimada entre US$ 30 e 50 milhões por ano) entre o fim de 2025 e o início de 2026. |
| **MacroFactor** | Contador com **algoritmo adaptativo**: recalcula o gasto calórico toda semana com base no peso real e no que você comeu | Cerca de US$ 11,99/mês ou US$ 71,99/ano (dado de terceiros). É a referência em "ajuste contínuo", mas é cobrado em dólar. |
| **Yazio, Lifesum e outros** | Contadores e planos de dieta | Apps internacionais com versão em português. |
| **Tecnonutri (Vitat)** | App brasileiro de diário alimentar, com chat com nutricionista para assinantes | Modelo híbrido app + nutricionista. |
| **Vitat Cuida e nutricionistas online** | Consulta online + cardápio + lista de compras | Cerca de R$ 249,90/mês. |
| **Dezenas de apps "Dieta com IA"** | Geradores de cardápio | Há muitos clones nas lojas de apps. |

**Mercado global de apps de dieta e nutrição:** cerca de US$ 5,8 bilhões em 2025 (Mordor Intelligence; outras estimativas ficam entre US$ 4,8 e 6,1 bilhões). Há dinheiro e há competição pesada.

**Lacunas que a pesquisa sugere** (hipóteses a validar, não fatos comprovados):

- Nenhum concorrente encontrado combina, **para o público brasileiro que treina**, os três pontos abaixo:
  - ajuste adaptativo de metas, como o MacroFactor;
  - cardápio com comida brasileira real: arroz e feijão, marmita, restaurante por quilo, padaria;
  - controle de **custo** da dieta.
- O ChatGPT gera um plano, mas **não acompanha**. Ele não lembra do seu peso da semana passada, não ajusta nada sozinho e não cobra você.

---

## 3. A barreira regulatória (o ponto mais crítico)

### 3.1 A lei

- **Lei 8.234/1991, art. 3º:** a prescrição dietética é **atividade privativa do nutricionista**. O CFN sustenta que, se outra pessoa exerce essa atividade, configura-se **exercício ilegal da profissão**, que pode ser denunciado aos conselhos ou ao Ministério Público.
- **Lei das Contravenções Penais, art. 47:** o exercício ilegal de profissão é punido com prisão simples de 15 dias a 3 meses ou multa. A jurisprudência exige habitualidade. Não encontrei decisão judicial aplicando esse artigo a um app de dieta.

### 3.2 O guia do CFN para aplicativos (publicado no site do CFN, arquivo de nov/2026)

O "Guia para a fiscalização sobre Clínicas de Emagrecimento e Aplicativos em Nutrição" responde diretamente à sua ideia. Trechos literais:

- Sobre criar o app: *"A criação e utilização de aplicativos não são atividades privativas do nutricionista [...]. Nesse sentido, na operação da plataforma, é pertinente a presença do nutricionista, a fim de gerir o sistema, promover melhorias e assegurar que as atividades privativas do nutricionista sejam exercidas por profissional habilitado."*
- Sobre o que é ilegal: *"A atuação ilegal se configura quando se identifica leigos no exercício de atividades privativas do nutricionista. Nesses casos, é importante orientar a empresa, solicitar o cadastro ou registro conforme o CNAE e requerer a apresentação de um nutricionista."*
- Sobre apps em que o próprio usuário monta a dieta: *"A elaboração e criação de aplicativos não fazem parte das atividades que o Sistema CFN/CRN regulamenta. Contudo, se a empresa responsável pelo aplicativo possui em sua equipe nutricionista, cabe ao CRN fiscalizar o profissional e convocar a empresa para registro ou cadastro."*
- Nas considerações finais: *"[...] o uso indiscriminado de aplicativos para prescrição alimentar colocam em risco a segurança e a saúde da população e devem ser combatidos."*

O guia também diz que o Sistema CFN/CRN reúne **mais de 240 mil profissionais**. É uma categoria grande e organizada.

### 3.3 O atalho "um nutricionista assina o que a IA gerou" também tem limite

- O mesmo guia trata de apps em que o nutricionista prescreve **com base só em formulário preenchido pelo cliente, sem consulta**. Isso *"pode apresentar indícios de infração"* ao Código de Ética.
- A telenutrição (Res. CFN 760/2023) deve ser síncrona ou híbrida, *"não havendo a possibilidade de ocorrer integralmente de forma assíncrona"*.
- O **novo Código de Ética (Res. CFN 856/2026)** aceita IA como apoio. Mas diz no art. 34, parágrafo único: *"Em hipótese alguma, a utilização de ferramentas tecnológicas ou inteligência artificial – IA poderá substituir a(o) nutricionista na interação direta"*. O art. 35 exige que o nutricionista valide as predições da ferramenta antes de usá-las. Pelas fontes consultadas, a vigência foi prorrogada para **23/01/2027**. Até lá vale a Res. 599/2018. As fontes divergem sobre o número da resolução que fez a prorrogação: 858 ou 156.

### 3.4 Como isso se traduz em risco prático

- **Na prática, a fiscalização sobre apps é branda**, porque o CFN não regula software. Apps como Fitia, Yazio e MyFitnessPal operam no Brasil. Já houve, porém, denúncia do CRN-5 à Câmara contra um app alemão de "plano alimentar por IA" vendido como "nutricionista de bolso" (2018).
- **O risco cresce com o posicionamento.** Prometer "substituir o nutricionista", chamar o produto de "nutricionista online" ou entregar "prescrição personalizada" atrai fiscalização, denúncia e problemas com o Código de Defesa do Consumidor por publicidade enganosa.
- **O risco cai quando o produto se posiciona como ferramenta:** calculadoras transparentes, educação, diário alimentar, metas que o próprio usuário define e ajusta, sugestões de cardápio, e um nutricionista responsável técnico pelas regras e pelo conteúdo.
- **O nome "NutricionistaOnline"** sugere um serviço prestado por nutricionista. Recomendo trocar a marca antes de qualquer lançamento público.

### 3.5 LGPD

Dados de saúde (peso, condições clínicas, dieta) são **dados pessoais sensíveis** (LGPD, art. 5º, II). Isso exige:

- consentimento específico e destacado;
- segurança reforçada;
- política de privacidade clara;
- cuidado com o envio desses dados para APIs de IA de terceiros.

### 3.6 Segurança do usuário

- **Transtornos alimentares:** pesquisadores alertam que chatbots podem agravar transtornos alimentares (Olhar Digital, nov/2025). Contagem de calorias e metas agressivas são gatilhos conhecidos.
- **Grupos de risco** precisam de triagem e encaminhamento a profissional, nunca de um plano automático. Isso inclui diabetes, doença renal, gestantes e lactantes, menores de idade e quem usa medicação para emagrecer (GLP-1).
- Um estudo da UFTM analisou uma dieta de emagrecimento gerada pelo ChatGPT e apontou riscos de usar IA sem acompanhamento.

---

## 4. A ciência apoia um app?

- **Apps funcionam, mas o efeito é modesto.** Meta-análises mostram cerca de −1 kg (2015), −2 kg em 3 meses e −2,8 kg em prazos maiores (2022, 34 estudos), comparado a controles. **O efeito é maior quando o app tem um humano junto**, dando coaching ou feedback.
- **A base científica para hipertrofia é sólida e padronizável:**
  - proteína de 1,4 a 2,0 g/kg/dia para a maioria de quem treina (posicionamento da ISSN, 2017);
  - de 2,3 a 3,1 g/kg/dia em déficit, para preservar massa magra;
  - a meta-análise de Morton et al. (2018) não encontrou ganho extra de massa magra acima de cerca de 1,6 g/kg/dia.

  Isso ajuda a construir regras transparentes e baseadas em evidência.
- **O ajuste adaptativo funciona.** Algoritmos como o do MacroFactor estimam o gasto calórico real a partir do peso e da ingestão, e convergem em 2 a 3 semanas de registro consistente. É exatamente o "manter e ajustar" que hoje exige retorno ao nutricionista.

---

## 5. Economia do negócio

- **Retenção é o desafio número 1 de qualquer app de saúde.** No dia 30, apps de saúde e fitness retêm de 3% a 4% dos usuários (Braze, AppsFlyer). Um resultado bom fica em torno de 8% (Adjust). Se o produto não resolver adesão, ele mesmo sofre o problema que quer resolver.
- **Disposição a pagar** (Vindi/Opinion Box):
  - em 2025, só 13% dos assinantes digitais pagavam app de saúde;
  - em 2026, 44% dos brasileiros têm gasto mensal com plataformas fitness como Wellhub e TotalPass;
  - 32% pagam alguma assinatura que nem usam.

  Existe hábito de pagar por fitness, mas app de saúde ainda é nicho.
- **Teto de preço natural:** o produto precisa custar bem menos que um nutricionista (R$ 150 a 250 por mês) e competir com o ChatGPT grátis e o Fitia freemium. Não encontrei dado confiável de quanto o brasileiro aceita pagar por esse tipo de app, então isso precisa ser **testado** (seção 7).
- **Canal B2B com academias:** as redes perdem de 40% a 60% dos alunos por ano e buscam retenção. Um produto de nutrição como benefício da academia, ou integrado a Wellhub e TotalPass, pode reduzir o custo de aquisição de usuários.

---

## 6. Recomendação de posicionamento

**Evitar:**

- prometer "dispensar o nutricionista";
- usar "nutricionista" no nome;
- vender "prescrição personalizada";
- competir em "gerar dieta" (o ChatGPT faz isso de graça).

**Apostar em:**

1. **Adesão como produto central:**
   - ajuste semanal de metas pela tendência de peso real (algoritmo adaptativo);
   - check-ins;
   - trocas rápidas de alimentos ("não tenho frango, o que uso?");
   - modo "comi fora".
2. **Realidade brasileira:** arroz e feijão, marmita, padaria, restaurante por quilo, lista de compras e **custo estimado da dieta** por semana.
3. **Foco em quem treina:** hipertrofia e definição, metas de proteína, timing em volta do treino e o que a ciência diz sobre suplementos básicos.
4. **Segurança e conformidade desde o início:**
   - triagem que bloqueia e encaminha grupos de risco;
   - avisos claros;
   - LGPD;
   - **um nutricionista como responsável técnico** pelas regras, pelo banco de alimentos e pelo conteúdo.
5. **Modelo híbrido opcional:** um plano premium com teleconsulta síncrona com nutricionista parceiro (dentro da Res. 760/2023). Isso gera uma segunda receita, dá credibilidade e transforma a categoria de adversária em parceira.

---

## 7. Próximos passos: validar antes de programar

1. **Conversar com um advogado de direito da saúde** sobre o posicionamento e os termos de uso. É barato perto do risco.
2. **Fazer de 15 a 20 entrevistas** com pessoas que treinam:
   - já tentaram dieta?
   - por que pararam?
   - usam Fitia, MyFitnessPal ou ChatGPT? O que falta neles?
   - quanto pagariam?
3. **Montar uma landing page com lista de espera** e testar 2 ou 3 preços. Medir a conversão.
4. **Conversar com 2 ou 3 nutricionistas esportivos** sobre parceria como responsável técnico e no plano premium.
5. **Fazer um MVP mínimo** focado só no ciclo de adesão: meta → registro simples → ajuste semanal. Medir a retenção no dia 30 contra o benchmark de 3% a 8%.

---

## 8. Fontes

**Mercado e público**
- [Jornal da USP: Brasil pode chegar a 70 mil academias até 2027](https://jornal.usp.br/?p=994758)
- [Gazeta do Povo: muitas academias, poucos clientes](https://www.gazetadopovo.com.br/economia/muitas-academias-poucos-clientes-grandes-redes-ameacam-pequenas/)
- [Sebrae PR: mercado de academias no Brasil](https://sebraepr.com.br/impulsiona/mercado-de-academias-no-brasil-dados-e-tendencias/)
- [Metrópoles: mercado fitness e franquias](https://www.metropoles.com/conteudo-especial/mercado-fitness-franquias)
- [Estado de Minas: retenção de alunos vira campo de batalha das academias (2026)](https://www.em.com.br/networking-e-negocios/2026/07/7469486-retencao-de-alunos-vira-novo-campo-de-batalha-das-academias-no-brasil.html)
- [Ministério da Saúde: Vigitel Brasil 2006–2024](https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/svsa/vigitel/vigitel-brasil-2006-2024.pdf/@@download/file)
- [Super Rádio Tupi: mais de 60% dos brasileiros acima do peso](https://www.tupi.fm/?p=2271923)
- [Mordor Intelligence: Diet and Nutrition Apps Market](https://www.mordorintelligence.com/industry-reports/diet-and-nutrition-apps-market)
- [Athletech News: aquisição do Cal AI pelo MyFitnessPal](https://athletechnews.com/myfitnesspal-cal-ai-acquisition)
- [Fitt Insider: MyFitnessPal adquire Cal AI](https://insider.fitt.co/myfitnesspal-acquires-rival-food-tracker-cal-ai/)
- [Tecnoblog: brasileiros gastam mais de R$ 100/mês com assinaturas](https://tecnoblog.net/noticias/brasileiros-gastam-mais-de-r-100-por-mes-com-assinaturas-diz-pesquisa/)
- [Vindi: Pesquisa Assinaturas 2025 (PDF)](https://blog.vindi.com.br/wp-content/uploads/2025/08/Pesquisa-Assinaturas-2025.pdf)
- [Medicina S/A: 7 em cada 10 brasileiros recorreram à IA para dúvidas de saúde](https://medicinasa.com.br/duvidas-saude-ia/)
- [Fast Company Brasil: "Doutor GPT"](https://fastcompanybrasil.com/ia/doutor-gpt-pesquisa-revela-que-cada-vez-mais-brasileiros-se-consultam-com-ia-entenda-riscos/)

**Custo do nutricionista**
- [Nutritotal: quanto ganha um nutricionista (tabela FNN 2025)](https://nutritotal.com.br/pro/material/quanto-ganha-um-nutricionista-guia-completo-sobre-salarios-e-honorarios/)
- [meutudo: quanto custa uma consulta com nutricionista em 2026](https://meutudo.com.br/blog/quanto-custa-uma-consulta-com-nutricionista/)
- [Cronoshare: quanto custa um nutricionista](https://www.cronoshare.com.br/quanto-custa/nutricionista)
- [Cronoshare: nutricionista esportivo](https://www.cronoshare.com.br/quanto-custa/nutricionista-esportivo)
- [Vitat Cuida: planos](https://vitat.com.br/vitat-cuida/planos/novo-plano-crm-anual/)
- [CFN: onde encontrar a tabela de honorários](https://cfn.org.br/legacy-45/)

**Regulação**
- [CFN: Guia para a fiscalização sobre Clínicas de Emagrecimento e Aplicativos em Nutrição (PDF)](https://cfn.org.br/wp-content/uploads/2026/11/GUIA-PARA-FISCALIZACAO-Clinicas-de-Emagracimento-e-Aplicativos-de-Nutricao_compressed.pdf)
- [CFN: prescrição dietética como atividade privativa do nutricionista (PDF)](https://cfn.org.br/wp-content/uploads/2023/11/AMPLIADA_PRESCRI%C3%87%C3%83O-DIET%C3%89TICA-COMO-ATIVIDADE-PRIVATIVA-DO-NUTRICIONISTA.pdf)
- [CFN: audiência sobre exercício ilegal (denúncia contra app de IA, 2018)](https://cfn.org.br/audiencia-discutira-exercicio-ilegal-da-profissao-de-nutricionista/)
- [LegisWeb: Resolução CFN nº 856/2026](https://www.legisweb.com.br/legislacao/?id=494878)
- [Singular Nutri: vigência do novo código de ética só em 2027](https://linksingular.com/nutrition/pt/blog/novo-codigo-de-etica-nutricionista-2026)
- [Planalto: Lei das Contravenções Penais (Decreto-Lei 3.688/1941)](https://planalto.gov.br/ccivil_03/Decreto-Lei/Del3688.htm)
- [Serpro: dados sensíveis na LGPD](https://serpro.gov.br/lgpd/menu/protecao-de-dados/dados-sensiveis-lgpd)
- [Metrópoles: IA pode montar dieta? Nutris alertam para riscos](https://www.metropoles.com/saude/ia-pode-montar-dieta-riscos)

**Ciência: adesão, apps e nutrição esportiva**
- [DIRECT: adesão e sucesso em dietas de longo prazo](https://pubmed.ncbi.nlm.nih.gov/19828901/)
- [A TO Z: adesão e perda de peso](https://pubmed.ncbi.nlm.nih.gov/18268511/)
- [Lemstra et al., 2016: meta-análise de adesão](https://www.doi.org/10.2147/PPA.S103649)
- [Fatores associados à adesão a programas de mudança de estilo de vida](https://www.doi.org/10.3390/IJERPH14080922)
- [Meta-análise de 2022: apps móveis e perda de peso](https://pmc.ncbi.nlm.nih.gov/articles/PMC9034427)
- [Meta-análise: coaching + apps de automonitoramento](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10155083/)
- [Meta-análise de 2025: apps no manejo da obesidade](https://pubmed.ncbi.nlm.nih.gov/40327853/)
- [ISSN Position Stand: protein and exercise (2017)](https://pubmed.ncbi.nlm.nih.gov/28642676/)
- [Morton et al., 2018: suplementação de proteína e hipertrofia](https://pubmed.ncbi.nlm.nih.gov/28698222/)
- [MacroFactor: precisão do algoritmo de gasto calórico](https://macrofactor.com/algorithm-accuracy/)
- [Revista Ciência Plural (UFRN): abandono do tratamento nutricional](https://periodicos.ufrn.br/rcp/article/download/40412/21461/154213)
- [UniCEUB: mulheres praticantes de atividade física e abandono de planos alimentares](https://repositorio.uniceub.br/jspui/bitstream/235/9274/1/21508736.pdf)
- [Agência FAPESP: motivos para dietas restritivas](https://agencia.fapesp.br/saude-humor-peso-e-etica-estao-entre-os-principais-motivos-para-a-adocao-de-dietas-restritivas/51306)
- [Olhar Digital: chatbots podem agravar transtornos alimentares](https://olhardigital.com.br/2025/11/13/medicina-e-saude/chatbots-de-ia-podem-agravar-transtornos-alimentares-dizem-pesquisadores/)
- [UFTM: análise de dieta gerada pelo ChatGPT](https://seer.uftm.edu.br/revistaeletronica/index.php/petbrasil/article/download/8025/7677/44379)

**Concorrentes e retenção**
- [Fitia: sobre nós](https://fitia.app/pt/sobre-nos/)
- [Fitia: política de privacidade (uso de modelos de IA)](https://fitia.app/pt/politica-de-privacidade/)
- [Canaltech: como usar o Tecnonutri](https://canaltech.com.br/apps/como-usar-o-app-tecnonutri-para-auxiliar-em-sua-dieta/)
- [MacroFactor Review 2026](https://calorie-trackers.com/reviews/macrofactor/)
- [Business of Apps: benchmarks de apps de saúde e fitness](https://businessofapps.com/data/health-fitness-app-benchmarks)
- [Braze: retenção de apps móveis](https://www.braze.com/resources/articles/mobile-app-retention)

**Limitações desta pesquisa:**
- Não encontrei número de downloads do Fitia no Brasil, nem o preço da assinatura em reais.
- As receitas de apps (Cal AI, MyFitnessPal) são estimativas de terceiros.
- Os números de academias variam conforme a metodologia.
- Algumas fontes sobre motivos de abandono e uso de IA são levantamentos pequenos ou reportagens.
