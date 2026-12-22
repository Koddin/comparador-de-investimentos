// Testes automatizados do Comparador de Investimentos.
//
// Como rodar (na raiz do repositório, sem instalar nada):
//   node --test tests/calculos.test.mjs
//
// Estratégia: em vez de copiar as fórmulas (cópia diverge do site),
// este arquivo extrai as declarações puras de cálculo de dentro do
// <script> do index.html publicado e as executa num contexto isolado
// (node:vm). Se uma função for renomeada/removida, o teste quebra na
// extração — que é o comportamento desejado.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, "index.html deve ter um bloco <script>");
const script = scriptMatch[1];

// Varre a partir de `start` respeitando strings e comentários, e
// devolve o índice logo após o fechamento balanceado (ou do ";"
// de nível zero, quando `stopAtSemicolon`).
function scanEnd(source, start, stopAtSemicolon = false) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && next === "*") {
      i = source.indexOf("*/", i + 2);
      assert.notEqual(i, -1, "comentário de bloco sem fechamento");
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { quote = c; continue; }
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") {
      depth--;
      if (depth === 0 && !stopAtSemicolon) return i + 1;
    } else if (c === ";" && depth === 0 && stopAtSemicolon) {
      return i + 1;
    }
  }
  throw new Error("fim da declaração não encontrado");
}

function extractVar(name) {
  const m = new RegExp(`var ${name} =`).exec(script);
  assert.ok(m, `variável ${name} não encontrada no script`);
  return script.slice(m.index, scanEnd(script, m.index + m[0].length, true));
}

function extractFunction(name) {
  const m = new RegExp(`function ${name}\\(`).exec(script);
  assert.ok(m, `função ${name} não encontrada no script`);
  const brace = script.indexOf("{", m.index);
  return script.slice(m.index, scanEnd(script, brace));
}

const declarations = [
  ...["DIAS_POR_MES", "IOF", "PRODUCTS", "FUNDS"].map(extractVar),
  ...[
    "aliquotaIR", "parseNum", "clamp", "monthlyRate", "simulate",
    "cdbEquivalencePct", "aliquotaFundo", "comeCotasRate",
    "simulateFund", "pricePmt", "amortSchedule", "scheduleSummary",
    "effectiveRate", "consorcioSchedule",
  ].map(extractFunction),
].join("\n");

const context = vm.createContext({ console });
vm.runInContext(
  declarations +
    "\nglobalThis.api = { DIAS_POR_MES, PRODUCTS, FUNDS, aliquotaIR," +
    " parseNum, clamp, simulate, cdbEquivalencePct, aliquotaFundo," +
    " comeCotasRate, simulateFund, pricePmt, amortSchedule," +
    " scheduleSummary, effectiveRate, consorcioSchedule };",
  context
);
const api = context.api;

function approx(actual, expected, tolerance = 0.01, label = "valor") {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: esperado ≈ ${expected}, obtido ${actual}`
  );
}

function baseParams(overrides = {}) {
  return {
    inicial: 50000, aporte: 0, meses: 24, unidade: "meses", prazoRaw: 24,
    cdi: 0.1365, selic: 0.1375, pctCdb: 1.10, pctLci: 0.90,
    custodia: 0.0020, pctFundo: 1.00, adm: 0.0050, tr: 0.001688,
    ipca: 0.0482, ...overrides,
  };
}
const prod = (id) => api.PRODUCTS.find((p) => p.id === id);
const fund = (id) => api.FUNDS.find((f) => f.id === id);

function consParams(overrides = {}) {
  return {
    tipo: "imovel", carta: 300000, prazo: 200, adm: 0.2119,
    reserva: 0.02, seguro: 0, reajuste: 0.05, indice: "INCC",
    contemplacao: 60, lanceTipo: "nenhum", lance: 0,
    finEntrada: 0, finTaxa: 0.0110, finSistema: "sac", ...overrides,
  };
}

/* ---------- integridade da página ---------- */

test("sintaxe do script inline é válida", () => {
  assert.doesNotThrow(() => new vm.Script(script));
});

test("hash SHA-256 da CSP confere com o script atual", () => {
  const meta = html.match(/script-src 'sha256-([^']+)'/);
  assert.ok(meta, "meta CSP deve autorizar o script por hash");
  const digest = createHash("sha256").update(script, "utf8").digest("base64");
  assert.equal(meta[1], digest,
    "editou o <script>? Recalcule o hash (ver README, seção Segurança)");
});

test("aviso de privacidade do feedback está presente e sem expor e-mail", () => {
  for (const trecho of [
    "Privacidade do feedback", "Web3Forms", "CleanTalk/Akismet",
    "Não usamos esses dados para marketing", "acesso ou exclusão",
    "guardados por até 30 dias",
  ]) {
    assert.ok(html.includes(trecho), `aviso deve conter: ${trecho}`);
  }
  assert.ok(!html.includes("@gmail.com"),
    "endereço de destino do feedback não pode aparecer no código");
});

/* ---------- tributação e entrada ---------- */

test("IR regressivo: alíquotas nas fronteiras de prazo", () => {
  const casos = [
    [1, 0.225], [180, 0.225], [181, 0.20], [360, 0.20],
    [361, 0.175], [720, 0.175], [721, 0.15], [3650, 0.15],
  ];
  for (const [dias, aliquota] of casos) {
    assert.equal(api.aliquotaIR(dias), aliquota, `${dias} dias`);
  }
});

test("parseNum aceita formato brasileiro e rejeita lixo", () => {
  assert.equal(api.parseNum("1.234,56"), 1234.56);
  assert.equal(api.parseNum("R$ 10.000"), 10000);
  assert.equal(api.parseNum("13,65%"), 13.65);
  assert.ok(Number.isNaN(api.parseNum("10abc")));
  assert.ok(Number.isNaN(api.parseNum("1,2,3")));
  assert.equal(api.clamp(Number.NaN, 0, 100, 42), 42);
  assert.equal(api.clamp(150, 0, 100, 42), 100);
});

/* ---------- renda fixa: CDB x LCI ---------- */

// Valores dos posts da marca: R$ 50 mil, CDI 13,65% a.a.,
// CDB a 110% do CDI, LCI a 90% do CDI. O "6 meses" do post é
// 182 dias corridos (IR de 20%); em 2 anos o IR cai para 15%.
test("CDB 110% x LCI 90% em 182 dias: LCI vence", () => {
  const meses = 182 / api.DIAS_POR_MES;
  const p = baseParams({ meses });
  const cdb = api.simulate(prod("cdb"), p, meses);
  const lci = api.simulate(prod("lci"), p, meses);
  approx(cdb.ganhoLiquido, 2889.80, 0.01, "ganho líquido CDB 182d");
  approx(lci.ganhoLiquido, 2973.90, 0.01, "ganho líquido LCI 182d");
  assert.ok(lci.liquido > cdb.liquido);
});

test("CDB 110% x LCI 90% em 2 anos: CDB vence", () => {
  const p = baseParams({ meses: 24 });
  const cdb = api.simulate(prod("cdb"), p, 24);
  const lci = api.simulate(prod("lci"), p, 24);
  approx(cdb.ganhoLiquido, 13720.91, 0.01, "ganho líquido CDB 2a");
  approx(lci.ganhoLiquido, 13039.61, 0.01, "ganho líquido LCI 2a");
  assert.ok(cdb.liquido > lci.liquido);
});

test("equivalência CDB x LCI por bisseção", () => {
  const meses182 = 182 / api.DIAS_POR_MES;
  const p182 = baseParams({ meses: meses182 });
  const lci182 = api.simulate(prod("lci"), p182, meses182);
  approx(api.cdbEquivalencePct(p182, lci182.liquido), 113.32, 0.01,
    "equivalência em 182 dias (% do CDI)");

  const p24 = baseParams({ meses: 24 });
  const lci24 = api.simulate(prod("lci"), p24, 24);
  approx(api.cdbEquivalencePct(p24, lci24.liquido), 104.88, 0.01,
    "equivalência em 2 anos (% do CDI)");
});

test("IOF regressivo + IR em resgate de 15 dias", () => {
  const meses = 15 / api.DIAS_POR_MES;
  const p = baseParams({ inicial: 10000, meses });
  const cdb = api.simulate(prod("cdb"), p, meses);
  approx(cdb.iof, 28.83, 0.01, "IOF (50% do rendimento no dia 15)");
  approx(cdb.ir, 6.49, 0.01, "IR de 22,5% sobre o rendimento sem IOF");
  approx(cdb.liquido, 10022.34, 0.01, "líquido em 15 dias");
});

/* ---------- fundos: come-cotas ---------- */

test("come-cotas semestral em fundo de longo prazo", () => {
  // R$ 100 mil, 100% do CDI (13,65% a.a.), adm. 0,50% a.a., 12 meses.
  // Come-cotas de 15% no mês 6 e ajuste no resgate (IR de 17,5%).
  const p = { inicial: 100000, aporte: 0, meses: 12, cdi: 0.1365, selic: 0.1375, ipca: 0.0482 };
  const r = api.simulateFund(fund("rflp"), p, 12, { ret: 1.00, adm: 0.0050 });
  approx(r.comeCotas, 950.99, 0.01, "come-cotas do semestre");
  approx(r.ir, 2278.76, 0.01, "IR total (come-cotas + ajuste)");
  approx(r.liquido, 110742.70, 0.01, "líquido do fundo LP");
});

test("fundo de ações não tem come-cotas; IR de 15% só no resgate", () => {
  assert.equal(api.comeCotasRate("acoes"), 0);
  assert.equal(api.comeCotasRate("lp"), 0.15);
  assert.equal(api.comeCotasRate("cp"), 0.20);
  const p = { inicial: 100000, aporte: 0, meses: 12, cdi: 0.1365, selic: 0.1375, ipca: 0.0482 };
  const r = api.simulateFund(fund("acoes"), p, 12, { ret: 0.16, adm: 0.0200 });
  assert.equal(r.comeCotas, 0);
  approx(r.ir, 2052.00, 0.01, "IR de 15% sobre o ganho");
  approx(r.liquido, 111628.00, 0.01, "líquido do fundo de ações");
});

/* ---------- financiamento: SAC, Price, extra, taxa efetiva ---------- */

test("SAC R$ 120 mil / 12 meses / 1% a.m.", () => {
  const s = api.scheduleSummary(api.amortSchedule("sac", 120000, 12, 0.01, 0, "prazo"), 120000);
  approx(s.primeira, 11200.00, 0.005, "primeira parcela SAC");
  approx(s.ultima, 10100.00, 0.005, "última parcela SAC");
  approx(s.totalPago, 127800.00, 0.01, "total pago SAC");
  approx(s.totalJuros, 7800.00, 0.01, "total de juros SAC");
});

test("Price R$ 120 mil / 12 meses / 1% a.m.", () => {
  approx(api.pricePmt(120000, 12, 0.01), 10661.85, 0.01, "parcela Price");
  const s = api.scheduleSummary(api.amortSchedule("price", 120000, 12, 0.01, 0, "prazo"), 120000);
  approx(s.primeira, 10661.85, 0.01, "primeira parcela Price");
  approx(s.totalJuros, 7942.26, 0.01, "total de juros Price");
  assert.equal(s.meses, 12);
});

test("amortização extra reduzindo prazo quita antes e economiza juros", () => {
  const s = api.scheduleSummary(api.amortSchedule("sac", 120000, 12, 0.01, 5000, "prazo"), 120000);
  assert.equal(s.meses, 8);
  approx(s.primeira, 16200.00, 0.005, "primeira parcela com extra");
  approx(s.totalJuros, 5400.00, 0.01, "juros com extra (sem extra: 7800)");
});

test("taxa efetiva de contrato e CET com tarifas", () => {
  // Ida e volta: a taxa que gera a parcela Price de R$ 120 mil/12m a
  // 1% a.m. tem que ser recuperada pela bisseção.
  approx(api.effectiveRate(120000, api.pricePmt(120000, 12, 0.01), 12) * 100,
    1.00, 0.0001, "taxa efetiva ida e volta (% a.m.)");
  // Contrato de referência da tela: R$ 50 mil, 48x de R$ 1.650.
  approx(api.effectiveRate(50000, 1650, 48) * 100, 2.06, 0.01,
    "taxa efetiva embutida (% a.m.)");
  approx(api.effectiveRate(50000 - 1500, 1650, 48) * 100, 2.21, 0.01,
    "CET aproximado com R$ 1.500 de tarifas (% a.m.)");
});

/* ---------- consórcio ---------- */

test("consórcio de referência: 300 mil / 180 meses / adm. 18% / reserva 2% / reajuste 5%", () => {
  const c = api.consorcioSchedule(consParams({
    prazo: 180, adm: 0.18, reserva: 0.02, reajuste: 0.05, contemplacao: 60,
  }));
  approx(c.primeira, 2000.00, 0.005, "parcela inicial");
  approx(c.ultima, 3959.86, 0.01, "última parcela");
  approx(c.totalPago, 517885.53, 0.01, "total pago");
});

test("consórcio padrão da tela: 300 mil / 200 meses / adm. 21,19% / contemplação no mês 60", () => {
  const c = api.consorcioSchedule(consParams());
  approx(c.primeira, 1847.85, 0.01, "parcela inicial");
  approx(c.ultima, 4033.62, 0.01, "última parcela");
  approx(c.cartaCont, 364651.88, 0.01, "carta na contemplação suposta");
  approx(c.totalPago, 556854.95, 0.01, "total pago");
});

test("consórcio sem reajuste: parcela constante", () => {
  const c = api.consorcioSchedule(consParams({
    carta: 120000, prazo: 12, adm: 0.12, reserva: 0, reajuste: 0, contemplacao: 6,
  }));
  approx(c.primeira, 11200.00, 0.005, "parcela inicial");
  approx(c.ultima, 11200.00, 0.005, "última parcela");
  approx(c.totalPago, 134400.00, 0.01, "total pago");
});

test("lance embutido reduz o crédito; lance livre sai do bolso", () => {
  const embutido = api.consorcioSchedule(consParams({ lanceTipo: "embutido", lance: 0.25 }));
  approx(embutido.credito, 273488.91, 0.01, "crédito liberado (embutido)");
  approx(embutido.totalPago, 430937.82, 0.01, "total pago (embutido)");
  approx(embutido.ultima, 2864.23, 0.01, "última parcela (embutido)");

  const livre = api.consorcioSchedule(consParams({ lanceTipo: "livre", lance: 0.25 }));
  approx(livre.lanceBolso, 91162.97, 0.01, "lance do bolso (livre)");
  approx(livre.totalPago, 522100.78, 0.01, "total pago (livre)");
  approx(livre.credito, livre.cartaCont, 0.005, "crédito integral (livre)");
});
