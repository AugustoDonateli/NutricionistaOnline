# Plano comercial (v0.1)

**Data:** 15/12/2026
**Princípio:** o projeto nasce pensado para ser vendido. Cada decisão de produto deve ajudar a **atrair, converter e reter** pagantes, e a deixar a empresa **vendável** no futuro.

> Números de mercado abaixo são referências para planejar, não promessas. Preços e metas são **hipóteses a testar**.

---

## 1. Duas formas de "vender"

1. **Vender assinaturas** (o foco): pessoas físicas e, depois, academias e empresas.
2. **Um dia, vender a empresa.** Exemplo real: o Cal AI foi comprado pelo MyFitnessPal depois de chegar a cerca de 15 milhões de downloads. Para isso, a empresa precisa ter marca registrada, ativos próprios, métricas confiáveis e conformidade legal (seção 8).

---

## 2. Modelo de receita

### 2.1 Planos (proposta inicial)

| Plano | O que inclui | Objetivo |
|---|---|---|
| **Grátis** | Cadastro e metas, registro manual e por código de barras, **alguns pratos no montador por semana**, progresso básico. | Atrair e criar hábito. |
| **Premium** | Montador ilimitado, cardápio da semana, ajuste semanal das metas, registro por foto e texto com IA, coach de IA, despensa e lista de compras com custo. | Receita principal. |
| **Premium + Nutri** (V3) | Tudo do Premium + teleconsulta com nutricionista parceiro + chat. | Ticket alto, legitimidade e público que exige profissional. |

### 2.2 Preço: hipóteses a testar

- **Âncora:** acompanhar uma dieta com nutricionista custa de R$ 150 a R$ 250 por mês. O nosso preço precisa parecer **uma fração disso**.
- **Referências:**
  - na App Store do Brasil, o MyFitnessPal aparecia com plano mensal de R$ 31,90 (listagem de 2025, a confirmar);
  - o Fitia cobra US$ 19,99/mês ou US$ 59,99/ano nos EUA.
- **Hipótese:** testar entre R$ 19,90 e R$ 39,90 por mês, com o **plano anual em destaque**. Em saúde e fitness, o anual responde por cerca de 60,6% da receita (Adapty 2026).
- Testar preços com a landing page e a lista de espera **antes** do lançamento.

### 2.3 Teste grátis e paywall

- Segundo a RevenueCat (2026), testes grátis mais longos convertem melhor:
  - de 17 a 32 dias, a mediana de conversão é de 42,5%;
  - com menos de 4 dias, cai para 25,5%.
- Paywall "duro" converte mais em até 35 dias (10,7%, contra 2,1% do freemium). Mas apps de saúde e fitness costumam usar um **modelo misto**: parte grátis, parte no teste.
- **Proposta:** o grátis serve como "isca" com o montador limitado. O teste grátis do Premium tem 7 a 14 dias, **com aviso antes de cobrar** e **cancelamento em um clique**. A reclamação mais comum do setor no Reclame Aqui é cobrança depois do teste e cancelamento difícil, então isso vira um diferencial de confiança.

### 2.4 Taxas das lojas e venda pelo site

- **Apple no Brasil:** desde junho de 2026, por acordo com o CADE, permite pagamento alternativo e link para compra no site. A Apple fala em comissão reduzida de 10% para a maioria dos desenvolvedores e 15% sobre vendas feitas pelo link. A imprensa traz leituras diferentes (até 21% + 5%). **Confirmar nos termos oficiais antes de decidir.**
- **Google Play:** comissão sobre assinaturas, a confirmar nos termos atuais.
- **Estratégia:** vender também pelo **site** (Pix e cartão), o que reduz taxas e dá controle sobre o cliente.

### 2.5 Receitas futuras

- **B2B academias:** a academia paga por aluno ativo ou um valor fixo e oferece o app como benefício ("nutrição da sua academia", com a marca dela). O argumento de venda é a retenção, porque as academias perdem de 40% a 60% dos alunos por ano.
- **Personal trainers:** o personal tem um plano para acompanhar os alunos, com comissão ou desconto por indicação.
- **Empresas, Wellhub e TotalPass:** entrar como app parceiro.
- **Marmitas parceiras e mercados:** comissão por pedido.
- **Cuidado com suplementos e afiliados:** podem comprometer a credibilidade. Se houver, que seja transparente e nunca misturado com a sugestão de dieta.

### 2.6 Custo de IA

Cada foto analisada e cada conversa com o coach têm custo. O preço e os limites do plano grátis precisam ser calculados com o **custo de IA por usuário ativo**, que vai ser definido no documento de arquitetura. O Montador de Prato usa fotos prontas, então tem custo de IA praticamente zero.

---

## 3. Estratégia de lançamento (por fases)

| Fase | O que fazer | Meta |
|---|---|---|
| **0. Pré-lançamento** | Definir nome e marca. Fazer landing page com lista de espera e teste de preço. Criar perfis no Instagram e TikTok mostrando o **Montador de Prato** (o "uau" é o conteúdo). Mostrar a construção do app em público ("build in public"). | Juntar lista de espera e validar o interesse |
| **1. Beta fechado** | De 20 a 50 pessoas: amigos, colegas de academia. Medir uso, colher depoimentos reais e corrigir o que incomoda. | Retenção no dia 30 acima da referência do setor |
| **2. Lançamento** | Abrir nas lojas. Ativar indicações, criadores de conteúdo, conteúdo para o Google e parcerias com academias do bairro. | Primeiros pagantes e custo de aquisição sob controle |
| **3. Escala** | B2B (academias, personal trainers, empresas), plano com nutricionista, novas cidades e regiões. | Receita recorrente previsível |

---

## 4. Técnicas de aquisição

1. **O montador como conteúdo.** Vídeos curtos mostrando o prato sendo montado peça por peça: "montei meu almoço de cutting com R$ 12", "prato de 50 g de proteína com o que tinha na geladeira". É visual e se explica sozinho.
2. **Criadores de conteúdo.**
   - O Cal AI cresceu pagando **um valor fixo mensal** a cerca de 250 influenciadores no TikTok e no Instagram, medindo só downloads.
   - Para nós, a versão inicial é começar com **micro-influenciadores fitness brasileiros**, medir os downloads de cada um com links ou códigos próprios e manter só quem traz resultado.
3. **Indicação** ("indique e ganhe"). O Fitia, por exemplo, dá um mês grátis a quem indica e 10% de desconto ao amigo. Variante para nós: **desafio entre amigos**, em que o grupo ganha benefícios juntos.
4. **Compartilhamento do prato.** A imagem bonita com a marca do app cria um ciclo de divulgação orgânico.
5. **Calculadoras grátis e conteúdo para o Google** ("quanto de proteína para hipertrofia", "marmita fitness barata"). Trazem tráfego contínuo sem pagar anúncio.
6. **Academias de bairro e personal trainers.** QR Code na recepção, código de convite com benefício para o aluno e comissão para o personal.

---

## 5. Técnicas de conversão e retenção

- **O valor aparece antes do cadastro.** A pessoa responde 3 ou 4 perguntas e **vê o primeiro prato montado** antes de criar a conta. O momento "uau" acontece nos primeiros 2 minutos.
- **O paywall aparece depois do valor**, não antes. Exemplo: ao pedir o cardápio da semana inteira.
- **Check-in semanal** com resumo, conquistas e ajuste explicado. Dá à pessoa um motivo para voltar.
- **Notificações úteis**, não chatas: "seu almoço de hoje está pronto para montar", "faltam 40 g de proteína; que tal um iogurte?".
- **Plano anual com desconto** em destaque.
- **Recuperar quem cancela:** perguntar o motivo e oferecer uma pausa em vez do cancelamento.
- **Social:** grupos de amigos e desafios da academia aumentam o compromisso.

---

## 6. Regras de marketing (para não ter problema)

- **Nunca** usar "nutricionista", "consulta", "prescrição" ou "dieta prescrita" para o produto automático.
- **Sem promessa de resultado** ("perca 10 kg em 30 dias") e **sem "antes e depois" gerado por IA**.
- **Depoimentos só reais**, com autorização por escrito.
- Publicidade com influenciadores **identificada** (#publi), seguindo as regras do CONAR.
- Cancelamento fácil, cobrança transparente e aviso antes de renovar, conforme o Código de Defesa do Consumidor.
- LGPD: consentimento separado para uso de dados em marketing.

---

## 7. Métricas desde o primeiro dia

| Métrica | O que mede | Referência |
|---|---|---|
| Ativação | % de quem montou o primeiro prato | Definir no beta |
| Retenção D1, D7, D30 | % que volta | Saúde e fitness, D30: cerca de 3% a 4% é o típico; 8% ou mais é bom |
| Conversão teste → pago | % de quem paga após o teste | Mediana de 25% a 42%, conforme a duração (RevenueCat) |
| Churn mensal | % de pagantes que cancelam | Acompanhar mês a mês |
| CAC | Custo para conseguir um pagante | Por canal (influenciador, indicação, academia) |
| LTV | Receita total média por pagante | LTV/CAC acima de 3 é a meta clássica |
| Custo de IA por usuário | Quanto a IA custa por mês | Precisa caber no preço |
| Fator viral | Convites e compartilhamentos por usuário | Quanto maior, menor o CAC |

---

## 8. Deixar a empresa "vendável"

- **Marca registrada no INPI** e domínio próprio. Fazer isso logo que o nome for escolhido.
- **Ativos próprios:** fotos do montador com cessão de direitos, banco de alimentos licenciado (a TBCA exige licença paga para uso comercial), código-fonte da empresa.
- **Empresa formal (CNPJ)** com atividade principal de tecnologia. Avaliar com contador e advogado o cadastro no CRN, se houver serviço de nutrição como atividade secundária.
- **LGPD em ordem:** política de privacidade, registro de consentimentos, segurança.
- **Métricas confiáveis e históricas** (analytics desde o beta).
- **Documentação** do produto e do código, como estes documentos.

---

## 9. Próximos passos comerciais

1. Escolher o nome, checar INPI e domínio.
2. Montar a landing page com lista de espera e teste de preço.
3. Produzir o protótipo do Montador de Prato para usar como conteúdo e como teste com amigos.
4. Definir os critérios do beta fechado e as métricas a coletar.

---

## Fontes

- [RevenueCat: State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/)
- [RevenueCat: tendências e benchmarks de apps por assinatura 2026](https://revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026)
- [Adapty: State of in-app subscriptions 2026](https://adapty.io/state-of-in-app-subscriptions-2026)
- [RevenueCat: entrevista com Jake Castillo (Cal AI), 2026](https://www.revenuecat.com/blog/growth/jake-castillo-cal-ai-sub-club-podcast-2026)
- [Funnelfox: o marketing de influenciadores do Cal AI](https://blog.funnelfox.com/cal-ai-influencer-marketing/)
- [Starter Story: crescimento do Cal AI](https://www.starterstory.com/cal-ai-breakdown)
- [Apple: mudanças no iOS no Brasil (jun/2026)](https://www.apple.com/br/newsroom/2026/06/apple-announces-changes-to-ios-in-brazil/)
- [TecMundo: Apple oficializa lojas externas e pagamentos alternativos no Brasil](https://www.tecmundo.com.br/mercado/413975-apple-oficializa-lojas-externas-no-brasil-e-outros-meios-de-pagamento-na-app-store.htm)
- [CADE: acordo com a Apple](https://www.gov.br/cade/en/matters/news/cade-signs-a-cease-and-desist-agreement-with-apple)
- [MyFitnessPal na App Store do Brasil](https://apps.apple.com/BR/app/id341232718)
- [Fitia: programa de indicação](https://fitia.app/pt/ajuda/artigos/get-fitia-premium-free/)
- Demais fontes (custo de nutricionista, evasão de academias, retenção de apps, Reclame Aqui): ver [pesquisa-de-viabilidade.md](pesquisa-de-viabilidade.md) e [concorrencia-e-diferenciais.md](concorrencia-e-diferenciais.md).
