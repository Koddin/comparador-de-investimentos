# Comparador de Investimentos

Ferramenta web para comparar investimentos brasileiros de renda fixa e fundos pelo **rendimento líquido de imposto de renda** — porque é o valor que efetivamente fica com o investidor. Inclui ainda uma caixa de ferramentas de **financiamento** (SAC x Price, amortização extra e taxa efetiva de contrato).

🔗 **Demo ao vivo:** https://koddin.github.io/comparador-de-investimentos/

## O que faz

### Renda fixa
Compara lado a lado **CDB, LCI/LCA, Tesouro Selic, fundo de renda fixa e poupança**, a partir de valor inicial, aporte mensal, prazo e taxas editáveis de cada produto. Inclui modo **meta/objetivo** (aporte mensal necessário para juntar um valor em um prazo, líquido de tributos) e **ganho real** descontado o IPCA de 12 meses.

### Fundos de investimento
Compara **renda fixa longo prazo, renda fixa curto prazo, multimercado, ações, cambial e previdência (VGBL)**, com rentabilidade hipotética e taxa de administração editáveis por tipo.

### Financiamento
- **SAC x Price** lado a lado: primeira/última parcela, total pago e de juros, gráfico de saldo devedor e tabela de amortização
- **Amortização extra** mensal, com opção de reduzir prazo ou parcela e economia calculada
- **Taxa efetiva de contrato**: descobre a taxa embutida a partir de valor financiado, parcela e prazo, com CET aproximado incluindo tarifas
- **Comparador de propostas** A/B pelo custo total

### Tributação modelada com fidelidade
- **IR regressivo** (22,5% → 20% → 17,5% → 15%), calculado por lote de aporte
- **IOF regressivo** nos primeiros 30 dias
- **Come-cotas semestral** (maio e novembro): 15% em fundos de longo prazo, 20% em curto prazo, com ajuste no resgate
- **Isenções** de LCI/LCA e poupança para pessoa física
- **Fundo de ações**: 15% de IR apenas no resgate, sem come-cotas
- **Previdência VGBL**: tabela regressiva de 35% a 10%, sem come-cotas
- **Custódia B3** de 0,20% a.a. no Tesouro Selic sobre o saldo acima de R$ 10 mil
- **Regra atual da poupança** (0,5% a.m. + TR ou 70% da Selic + TR)

### Taxas oficiais em tempo real
Selic, CDI, TR e IPCA (12 meses) são buscados ao abrir a página diretamente nas **APIs públicas do Banco Central do Brasil** (SGS — séries 432, 4389, 226 e 13522), com a data do dado exibida na tela. Sem conexão, a ferramenta usa valores de referência sinalizados; qualquer taxa pode ser editada para simular cenários.

### Extras
Compartilhar simulação por link com parâmetros, imprimir/salvar PDF e aba **"Como calculo"** com fórmulas, fontes oficiais e premissas.

## Tecnologias

- HTML, CSS e JavaScript puros — sem frameworks e sem etapa de build
- Arquivo único (`index.html`), responsivo, com modo claro/escuro
- Fetch nas APIs do Banco Central (CORS liberado pela fonte oficial)

## Como rodar localmente

Basta abrir o `index.html` no navegador, ou servir a pasta:

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

## Aviso

Ferramenta educacional. As simulações usam premissas editáveis e não constituem recomendação de investimento nem de crédito. Rentabilidade passada ou hipotética não garante retorno futuro.

## Autor

**Giovane Amaral** — Finanças · Marketing · Tecnologia
[LinkedIn](https://www.linkedin.com/in/giovane-amaral/)
