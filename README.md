# Comparador de Investimentos — Finança em Código

Ferramenta web da **Finança em Código** ([@financaemcodigo](https://www.instagram.com/financaemcodigo/)) para comparar investimentos brasileiros de renda fixa e fundos pelo **que sobra depois do imposto de renda** — porque é o valor que efetivamente fica com o investidor. A conta é aberta: premissas, fórmulas e fontes oficiais ficam na tela. Inclui ainda uma caixa de ferramentas de **crédito**: financiamento (SAC x Price, amortização extra e taxa efetiva de contrato), **consórcio x financiamento** e uma curadoria de **cursos gratuitos** de finanças e investimentos.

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

### Consórcio
- **Consórcio x financiamento** do mesmo bem, no mesmo prazo: quanto economiza no total (nominal e em valores de hoje) e qual é o preço da espera pela contemplação
- Taxa de administração e fundo de reserva **totais sobre a carta**, diluídos nas parcelas, com valores típicos editáveis por tipo de bem (imóvel/veículo)
- **Reajuste anual do grupo** (INCC, IPCA, IGP-M, preço do bem…) aplicado à carta e às parcelas, com parcela inicial, do ano da contemplação suposta e final
- Cenário de **contemplação** (sorteio/lance, sem data garantida) e **lance** livre ou embutido, com crédito liberado e parcela recalculada
- Gráfico de parcelas, tabela ano a ano e decomposição do total pago (fundo comum × taxas)

### Cursos grátis
Curadoria educativa de cursos online gratuitos de instituições como ANBIMA, B3 Educação, ENAP/Escola Virtual de Governo, Fundação Bradesco e Senac, organizados em trilhas ("Comece por aqui", "Renda fixa na prática" e "Para ir além"), com carga horária, nível, certificado e link oficial. Sem afiliados, sem patrocínio e sem recomendação personalizada; gratuidade e links conferidos em 22/12/2026, podendo mudar.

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
Compartilhar simulação por link com parâmetros, imprimir/salvar PDF, aba **"Como calculo"** com fórmulas, fontes oficiais e premissas, equivalência CDB x LCI calculada no cenário, sliders sincronizados de valor/aporte, resultado fixo no celular e **formulário de feedback** (nome, e-mail e mensagem) com envio pelo Web3Forms, aviso de privacidade no próprio formulário e sem exibir o endereço de destino na página.

## Tecnologias

- HTML, CSS e JavaScript puros — sem frameworks e sem etapa de build
- Arquivo único (`index.html`), responsivo (celular primeiro), com modo claro/escuro
- Identidade visual da Finança em Código: marinho `#18163D`, amarelo-sinal `#FEE400`, Sora/Inter/JetBrains Mono
- Fetch nas APIs do Banco Central (CORS liberado pela fonte oficial)

## Como rodar localmente

Basta abrir o `index.html` no navegador, ou servir a pasta:

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

## Testes automatizados

A suíte usa o test runner nativo do Node (sem dependências e sem build)
e extrai as funções de cálculo de dentro do próprio `index.html`, para
testar o código que vai ao ar — não uma cópia:

```bash
node --test tests/calculos.test.mjs
```

Cobertura: sintaxe do script inline, hash da CSP, aviso de privacidade
do feedback, IR regressivo nas fronteiras, CDB x LCI (182 dias e 2
anos) e equivalência por bisseção, IOF, come-cotas, SAC/Price,
amortização extra, taxa efetiva/CET e consórcio (cenários de
referência, padrão da tela, sem reajuste e lances). O workflow
`.github/workflows/testes.yml` roda a mesma suíte a cada push/PR.

## Segurança (CSP)

A CSP no `<head>` autoriza o script inline pelo hash SHA-256 do seu conteúdo
(`script-src 'sha256-...'`, sem `'unsafe-inline'`). **Ao editar qualquer
caractere dentro do bloco `<script>`, recalcule o hash e atualize a meta
CSP** — sem isso o navegador bloqueia o script e a página para de funcionar:

```bash
python3 - <<'PYEOF'
import re, hashlib, base64
s = open('index.html', encoding='utf-8').read()
m = re.search(r'<script>(.*?)</script>', s, re.S)
print(base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode())
PYEOF
```

## Checklist de qualidade (antes de publicar qualquer edição)

1. **Testes automatizados** — `node --test tests/calculos.test.mjs` verde
   (cálculos de referência SAC/Price/consórcio, CDB x LCI, come-cotas,
   taxa efetiva, sintaxe e hash da CSP). Se algum mudar sem intenção,
   não publique.
2. **Sintaxe** — extrair o `<script>` e rodar `node --check`; abrir a página
   servida localmente e conferir as 6 abas, claro/escuro e largura de celular
   (360px), incluindo feedback e impressão/PDF.
3. **CSP** — editou dentro do `<script>`? Recalcular o hash SHA-256 (acima) e
   atualizar a meta, senão o navegador bloqueia o script inteiro.
4. **Acessibilidade rápida** — navegar só com teclado (Tab/Shift+Tab, setas nas
   abas, Esc no feedback), foco sempre visível e nunca escondido atrás das
   abas fixas; todo campo com `<label>`; resultado nunca comunicado só por cor.
5. **Performance** — digitar e arrastar sliders não pode travar: renderização
   de input passa por `scheduleRender` (uma por aba por frame); formatadores
   `Intl.NumberFormat` são criados uma vez e reutilizados.
6. **Dados e segurança** — nenhum segredo/login no código (a chave do Web3Forms
   é pública por desenho); valores do visitante não saem do navegador, exceto
   taxas (BCB) e o feedback enviado; texto novo sem promessa de retorno nem
   recomendação personalizada, e taxas conferidas na data da publicação.

## Aviso

Ferramenta educacional. As simulações usam premissas editáveis e não constituem recomendação de investimento nem de crédito. Rentabilidade passada ou hipotética não garante retorno futuro.

## Autor

**Finança em Código** — tecnologia pra você não perder dinheiro
[Instagram](https://www.instagram.com/financaemcodigo/) · [LinkedIn](https://www.linkedin.com/in/giovane-amaral/)
