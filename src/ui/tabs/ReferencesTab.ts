import { Notice } from "obsidian";
import { SandboxSettings } from "../../types";
import { BastionStorage } from "../../storage";
import {
  DEADLINE_SCALE_TABLE,
  MASS_COMBAT_TABLE,
  NPC_PRICE_TABLE,
} from "../../references";
import { rollDiceExpression } from "../../dice";

export interface ReferencesTabContext {
  storage: BastionStorage;
  settings: SandboxSettings;
}

export function renderReferencesTab(container: HTMLElement, ctx: ReferencesTabContext) {
  const { storage, settings } = ctx;

  // Botões para abrir os documentos Markdown de referência no cofre
  const topCard = container.createDiv({ cls: "sbt-card" });
  const topRow = topCard.createDiv({ cls: "sbt-row-between" });
  topRow.createEl("h3", { text: "Documentos de Referência & Calculadoras d20" });
  const btnRow = topRow.createDiv({ cls: "sbt-row-gap" });

  const openMassBtn = btnRow.createEl("button", { text: "Abrir Nota: Combate em Massa" });
  openMassBtn.addEventListener("click", async () => {
    await storage.ensureReferenceDocs();
    await storage.openOrCreateNote(
      `${settings.referenceFolder}/Referência - Combate em Massa (Grupos Grandes).md`
    );
  });

  const openPricesBtn = btnRow.createEl("button", { text: "Abrir Nota: Prazos & Preços" });
  openPricesBtn.addEventListener("click", async () => {
    await storage.ensureReferenceDocs();
    await storage.openOrCreateNote(
      `${settings.referenceFolder}/Referência - Prazos e Preços de NPCs.md`
    );
  });

  // 1. Escala de Prazos com rolagem automática
  const deadlineCard = container.createDiv({ cls: "sbt-card" });
  deadlineCard.createEl("h3", { text: "Escala de Prazos (Dias / Horas / Semanas)" });
  const deadlineOut = deadlineCard.createDiv({ cls: "sbt-roll-banner" });
  deadlineOut.setText("Clique em uma fórmula abaixo para rolar o prazo automaticamente.");

  const dTable = deadlineCard.createEl("table", { cls: "sbt-table" });
  const dHead = dTable.createEl("thead").createEl("tr");
  for (const h of ["Complexidade", "Curta (Horas)", "Média (Dias)", "Longa (Semanas)", "Exemplos"]) {
    dHead.createEl("th", { text: h });
  }
  const dBody = dTable.createEl("tbody");
  for (const row of DEADLINE_SCALE_TABLE) {
    const tr = dBody.createEl("tr");
    tr.createEl("td", { text: row.complexity });
    addRollCell(tr, row.shortHours, "horas", deadlineOut);
    addRollCell(tr, row.mediumDays, "dias", deadlineOut);
    addRollCell(tr, row.longWeeks, "semanas", deadlineOut);
    tr.createEl("td", { text: row.examples });
  }

  // 2. Preços Gerais de NPCs com modificadores
  const priceCard = container.createDiv({ cls: "sbt-card" });
  priceCard.createEl("h3", { text: "Tabela de Preços Gerais de NPCs (PO)" });

  const modRow = priceCard.createDiv({ cls: "sbt-row-gap sbt-mb" });
  const urgencyCheck = makeCheck(modRow, "Urgência (×2)");
  const riskCheck = makeCheck(modRow, "Risco Mortal (+50%)");
  const bargainSel = modRow.createEl("select", { cls: "sbt-input sbt-w-auto" });
  bargainSel.createEl("option", { value: "0", text: "Barganha: Normal" });
  bargainSel.createEl("option", { value: "-1", text: "Barganha Sucesso (-1 dado)" });
  bargainSel.createEl("option", { value: "1", text: "Barganha Falha Crítica (+1 dado)" });

  const priceOut = priceCard.createDiv({ cls: "sbt-roll-banner" });
  priceOut.setText("Clique em uma fórmula de custo para rolar com os modificadores selecionados.");

  const pTable = priceCard.createEl("table", { cls: "sbt-table" });
  const pHead = pTable.createEl("thead").createEl("tr");
  for (const h of ["Especialização", "Rápido (Horas)", "Curto (Dias)", "Extenso (Semanas)", "Exemplos"]) {
    pHead.createEl("th", { text: h });
  }
  const pBody = pTable.createEl("tbody");
  for (const row of NPC_PRICE_TABLE) {
    const tr = pBody.createEl("tr");
    tr.createEl("td", { text: row.complexity });
    addPriceRollCell(tr, row.fastHours, urgencyCheck, riskCheck, bargainSel, priceOut);
    addPriceRollCell(tr, row.shortDays, urgencyCheck, riskCheck, bargainSel, priceOut);
    addPriceRollCell(tr, row.longWeeks, urgencyCheck, riskCheck, bargainSel, priceOut);
    tr.createEl("td", { text: row.examples });
  }

  priceCard.createEl("p", {
    text: "Componentes Materiais: Para conjuradores, o preço cobre apenas a mão de obra; componentes caros (ex: diamantes para Revivificar) são pagos à parte.",
    cls: "sbt-muted sbt-mt",
  });

  // 3. Tabela de Combate em Massa
  const massCard = container.createDiv({ cls: "sbt-card" });
  massCard.createEl("h3", { text: "Tabela de Escala de Tropas (Combate em Massa d20)" });
  const mTable = massCard.createEl("table", { cls: "sbt-table" });
  const mHead = mTable.createEl("thead").createEl("tr");
  for (const h of ["HOMENS", "TAM", "CA", "ATK", "PV", "DANO", "MOR", "DESL", "TÁTICA / DEGRADAÇÃO"]) {
    mHead.createEl("th", { text: h });
  }
  const mBody = mTable.createEl("tbody");
  for (const row of MASS_COMBAT_TABLE) {
    const tr = mBody.createEl("tr");
    tr.createEl("td", { text: String(row.men) });
    tr.createEl("td", { text: row.size });
    tr.createEl("td", { text: String(row.ac) });
    tr.createEl("td", { text: `+${row.atk}` });
    tr.createEl("td", { text: String(row.hp) });
    tr.createEl("td", { text: row.damage });
    tr.createEl("td", { text: `+${row.morale}` });
    tr.createEl("td", { text: row.speed });
    tr.createEl("td", { text: row.tacticsNote });
  }
}

function addRollCell(tr: HTMLTableRowElement, formula: string, unit: string, outEl: HTMLElement) {
  const td = tr.createEl("td");
  const btn = td.createEl("button", { text: formula, cls: "sbt-btn-xs" });
  btn.addEventListener("click", () => {
    const res = rollDiceExpression(formula);
    const msg = `Prazo rolado: ${res.total} ${unit} (${res.detail})`;
    outEl.setText(msg);
    new Notice(msg);
  });
}

function addPriceRollCell(
  tr: HTMLTableRowElement,
  formula: string,
  urgency: HTMLInputElement,
  risk: HTMLInputElement,
  bargain: HTMLSelectElement,
  outEl: HTMLElement
) {
  const td = tr.createEl("td");
  const btn = td.createEl("button", { text: `${formula} PO`, cls: "sbt-btn-xs" });
  btn.addEventListener("click", () => {
    const deltaDice = parseInt(bargain.value, 10) || 0;
    const adjustedFormula = adjustDiceCount(formula, deltaDice);
    const res = rollDiceExpression(adjustedFormula);
    let total = res.total;
    const mods: string[] = [];
    if (urgency.checked) {
      total *= 2;
      mods.push("Urgência ×2");
    }
    if (risk.checked) {
      total = Math.round(total * 1.5);
      mods.push("Risco Mortal +50%");
    }
    if (deltaDice !== 0) {
      mods.push(deltaDice < 0 ? "Barganha -1 dado" : "Falha Crítica +1 dado");
    }
    const modStr = mods.length > 0 ? ` [${mods.join(", ")}]` : "";
    const msg = `Custo rolado: ${total} PO (${res.detail})${modStr}`;
    outEl.setText(msg);
    new Notice(msg);
  });
}

function adjustDiceCount(formula: string, delta: number): string {
  if (delta === 0) return formula;
  return formula.replace(/(\d+)d(\d+)/i, (_m, cnt, sides) => {
    const next = Math.max(1, parseInt(cnt, 10) + delta);
    return `${next}d${sides}`;
  });
}

function makeCheck(parent: HTMLElement, label: string): HTMLInputElement {
  const lbl = parent.createEl("label", { cls: "sbt-checkbox-label" });
  const input = lbl.createEl("input", { type: "checkbox" });
  lbl.appendText(` ${label}`);
  return input;
}
