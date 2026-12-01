import { Notice } from "obsidian";
import { BastionData } from "../../types";
import { rollDiceExpression } from "../../dice";
import { addHistory, makeId } from "../helpers";

export interface TabContext {
  data: BastionData;
  save: () => Promise<void>;
  refresh: () => void;
}

const editingIds = new Set<string>();

function toggleEdit(id: string, refresh: () => void) {
  if (editingIds.has(id)) {
    editingIds.delete(id);
  } else {
    editingIds.add(id);
  }
  refresh();
}

export function renderOverviewTab(container: HTMLElement, ctx: TabContext) {
  const { data } = ctx;

  // Cartão de Métricas Editáveis
  const statsCard = container.createDiv({ cls: "sbt-card" });
  statsCard.createEl("h3", { text: "Resumo & Ficha Geral do Bastião" });

  const grid = statsCard.createDiv({ cls: "sbt-grid-4" });

  addNumberField(grid, "Dia Atual", data.currentDay, async (v) => {
    data.currentDay = Math.max(1, v);
    await ctx.save();
  });
  addNumberField(grid, "Total do Ciclo / Meta", data.totalDays, async (v) => {
    data.totalDays = Math.max(1, v);
    await ctx.save();
  });
  addNumberField(grid, "Nível de Fama", data.fameLevel, async (v) => {
    data.fameLevel = Math.max(0, v);
    await ctx.save();
  });
  addNumberField(grid, "Nível do Bastião", data.bastionLevel, async (v) => {
    data.bastionLevel = Math.max(1, v);
    await ctx.save();
  });
  addNumberField(grid, "Nível Médio do Grupo", data.partyAvgLevel, async (v) => {
    data.partyAvgLevel = Math.max(1, v);
    await ctx.save();
  });
  addNumberField(grid, "Tesouro Geral (PO)", data.treasuryPO, async (v) => {
    data.treasuryPO = v;
    await ctx.save();
  });
  addNumberField(grid, "Trabalhadores", data.inhabitants.workers, async (v) => {
    data.inhabitants.workers = Math.max(0, v);
    await ctx.save();
  });
  addNumberField(grid, "Defensores", data.inhabitants.defenders, async (v) => {
    data.inhabitants.defenders = Math.max(0, v);
    await ctx.save();
  });
  addNumberField(grid, "Outros Cidadãos", data.inhabitants.otherCitizens, async (v) => {
    data.inhabitants.otherCitizens = Math.max(0, v);
    await ctx.save();
  });

  const notesWrap = statsCard.createDiv({ cls: "sbt-mt" });
  notesWrap.createEl("label", { text: "Notas Gerais do Bastião", cls: "sbt-label" });
  const notesArea = notesWrap.createEl("textarea", {
    cls: "sbt-textarea",
    placeholder: "Ex: Regras da casa, localização do bastião, status atual...",
  });
  notesArea.value = data.notes;
  notesArea.addEventListener("change", async () => {
    data.notes = notesArea.value;
    await ctx.save();
  });

  renderRoomsSection(container, ctx);
  renderProductionsSection(container, ctx);
  renderPassiveActivitiesSection(container, ctx);
  renderRoutesSection(container, ctx);
}

function addNumberField(
  parent: HTMLElement,
  label: string,
  value: number,
  onChange: (val: number) => Promise<void>
) {
  const wrap = parent.createDiv({ cls: "sbt-field" });
  wrap.createEl("label", { text: label, cls: "sbt-label" });
  const input = wrap.createEl("input", { type: "number", cls: "sbt-input" });
  input.value = String(value);
  input.addEventListener("change", async () => {
    const num = parseInt(input.value, 10);
    if (!Number.isNaN(num)) {
      await onChange(num);
    }
  });
}

function labeledInput(
  parent: HTMLElement,
  label: string,
  type: "text" | "number",
  placeholder: string,
  initialValue = ""
): HTMLInputElement {
  const wrap = parent.createDiv({ cls: "sbt-field" });
  wrap.createEl("label", { text: label, cls: "sbt-label" });
  const input = wrap.createEl("input", { type, placeholder, cls: "sbt-input" });
  if (initialValue !== "") input.value = initialValue;
  return input;
}

function renderRoomsSection(container: HTMLElement, ctx: TabContext) {
  const { data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Salas & Salas Especiais (Base D&D 5.5 / 2024)" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome da Sala", "text", "Ex: Forja Arcana / Quartel");
  const capIn = labeledInput(form, "Capacidades / Benefícios", "text", "Ex: Permite forjar itens mágicos");
  const costIn = labeledInput(form, "Custo (PO)", "number", "Ex: 1000");

  const specialWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  const specialLabel = specialWrap.createEl("label", { cls: "sbt-checkbox-label" });
  const specialCheck = specialLabel.createEl("input", { type: "checkbox" });
  specialLabel.appendText(" Sala Especial");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  const addBtn = btnWrap.createEl("button", { text: "+ Sala", cls: "mod-cta" });
  addBtn.addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    data.rooms.push({
      id: makeId("room"),
      name,
      isSpecial: specialCheck.checked,
      capacities: capIn.value.trim(),
      costPO: parseInt(costIn.value, 10) || 0,
      notes: "",
    });
    addHistory(data, "bastiao", `Sala adicionada: ${name}${specialCheck.checked ? " (Especial)" : ""}`);
    await ctx.save();
    ctx.refresh();
  });

  if (data.rooms.length === 0) {
    card.createEl("p", { text: "Nenhuma sala cadastrada.", cls: "sbt-muted" });
    return;
  }

  for (const room of data.rooms) {
    if (editingIds.has(room.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome da Sala", "text", "Ex: Forja Arcana", room.name);
      const eCap = labeledInput(eGrid, "Capacidades", "text", "Ex: Benefícios da sala", room.capacities);
      const eCost = labeledInput(eGrid, "Custo (PO)", "number", "Ex: 1000", String(room.costPO));
      const eNotes = labeledInput(eGrid, "Notas", "text", "Observações opcionais", room.notes);

      const eSpecWrap = eGrid.createDiv({ cls: "sbt-field sbt-field-end" });
      const eSpecLbl = eSpecWrap.createEl("label", { cls: "sbt-checkbox-label" });
      const eSpec = eSpecLbl.createEl("input", { type: "checkbox" });
      eSpec.checked = room.isSpecial;
      eSpecLbl.appendText(" Sala Especial");

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => {
        toggleEdit(room.id, ctx.refresh);
      });
      const saveBtn = actRow.createEl("button", { text: "Salvar", cls: "mod-cta" });
      saveBtn.addEventListener("click", async () => {
        room.name = eName.value.trim() || room.name;
        room.capacities = eCap.value.trim();
        room.costPO = parseInt(eCost.value, 10) || 0;
        room.notes = eNotes.value.trim();
        room.isSpecial = eSpec.checked;
        editingIds.delete(room.id);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv();
    const titleRow = left.createDiv({ cls: "sbt-row-gap" });
    titleRow.createEl("strong", { text: room.name });
    if (room.isSpecial) {
      titleRow.createEl("span", { text: "Especial", cls: "sbt-badge sbt-badge-accent" });
    }
    titleRow.createEl("span", { text: `${room.costPO} PO`, cls: "sbt-badge" });
    if (room.capacities) {
      left.createEl("div", { text: room.capacities, cls: "sbt-muted" });
    }
    if (room.notes) {
      left.createEl("div", { text: room.notes, cls: "sbt-muted" });
    }

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => {
      toggleEdit(room.id, ctx.refresh);
    });
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.rooms = data.rooms.filter((r) => r.id !== room.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderProductionsSection(container: HTMLElement, ctx: TabContext) {
  const { data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Produções Passivas" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome da Produção", "text", "Ex: Destilaria / Pomar de Maçãs");
  const levelIn = labeledInput(form, "Nível da Produção", "number", "Ex: 1");
  const formulaIn = labeledInput(
    form,
    "Fórmula de Produção",
    "text",
    "Ex: 1d100 + nivel_bastiao + nivel_grupo"
  );
  const unitIn = labeledInput(form, "Nome da Unidade", "text", "Ex: Garrafas de bebida");
  const valIn = labeledInput(form, "Valor por Unidade (PO)", "number", "Ex: 2");
  const setupIn = labeledInput(form, "Custo Inicial (PO)", "number", "Ex: 1000");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  const addBtn = btnWrap.createEl("button", { text: "+ Produção", cls: "mod-cta" });
  addBtn.addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    data.passiveProductions.push({
      id: makeId("prod"),
      name,
      level: parseInt(levelIn.value, 10) || 0,
      formula: formulaIn.value.trim(),
      unitName: unitIn.value.trim(),
      unitValuePO: parseInt(valIn.value, 10) || 0,
      setupCostPO: parseInt(setupIn.value, 10) || 0,
      notes: "",
    });
    addHistory(data, "bastiao", `Produção passiva criada: ${name}`);
    await ctx.save();
    ctx.refresh();
  });

  if (data.passiveProductions.length === 0) {
    card.createEl("p", { text: "Nenhuma produção passiva cadastrada.", cls: "sbt-muted" });
    return;
  }

  for (const prod of data.passiveProductions) {
    if (editingIds.has(prod.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: Destilaria", prod.name);
      const eLvl = labeledInput(eGrid, "Nível", "number", "Ex: 1", String(prod.level));
      const eForm = labeledInput(
        eGrid,
        "Fórmula",
        "text",
        "Ex: 1d100 + nivel_bastiao + nivel_grupo",
        prod.formula
      );
      const eUnit = labeledInput(eGrid, "Unidade", "text", "Ex: Garrafas", prod.unitName);
      const eVal = labeledInput(eGrid, "PO/Unidade", "number", "Ex: 2", String(prod.unitValuePO));
      const eSetup = labeledInput(eGrid, "Custo Inicial (PO)", "number", "Ex: 1000", String(prod.setupCostPO));

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => {
        toggleEdit(prod.id, ctx.refresh);
      });
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        prod.name = eName.value.trim() || prod.name;
        prod.level = parseInt(eLvl.value, 10) || 1;
        prod.formula = eForm.value.trim() || "1d100";
        prod.unitName = eUnit.value.trim() || "unidades";
        prod.unitValuePO = parseInt(eVal.value, 10) || 0;
        prod.setupCostPO = parseInt(eSetup.value, 10) || 0;
        editingIds.delete(prod.id);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv();
    const row = left.createDiv({ cls: "sbt-row-gap" });
    row.createEl("strong", { text: `${prod.name} (Nv ${prod.level})` });
    row.createEl("span", { text: prod.formula, cls: "sbt-badge" });
    row.createEl("span", { text: `${prod.unitValuePO} PO / ${prod.unitName}`, cls: "sbt-badge" });
    if (prod.lastRollResult) {
      left.createEl("div", { text: `Última rolagem: ${prod.lastRollResult}`, cls: "sbt-muted" });
    }

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Rolar Produção", cls: "mod-cta" }).addEventListener("click", async () => {
      const res = rollDiceExpression(prod.formula, {
        nivel_bastiao: data.bastionLevel,
        nivel_grupo: data.partyAvgLevel,
        nivel_producao: prod.level,
      });
      const totalPO = res.total * prod.unitValuePO;
      prod.lastRollResult = `${res.total} ${prod.unitName} (${totalPO} PO) — [${res.detail}]`;
      new Notice(`${prod.name}: ${res.total} ${prod.unitName} = ${totalPO} PO!`);
      await ctx.save();
      ctx.refresh();
    });

    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => {
      toggleEdit(prod.id, ctx.refresh);
    });

    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.passiveProductions = data.passiveProductions.filter((p) => p.id !== prod.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderPassiveActivitiesSection(container: HTMLElement, ctx: TabContext) {
  const { data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Atividades Passivas (Ex: Comercialização)" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome da Atividade Passiva", "text", "Ex: Comercialização");
  const lvlIn = labeledInput(form, "Nível", "number", "Ex: 1");
  const poIn = labeledInput(form, "PO por Ciclo (+ ganho / - gasto)", "number", "Ex: 50 ou -20");

  const neutralWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  const neutralLabel = neutralWrap.createEl("label", { cls: "sbt-checkbox-label" });
  const neutralCheck = neutralLabel.createEl("input", { type: "checkbox" });
  neutralLabel.appendText(" Neutro (gastos = ganhos)");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ Ativ. Passiva", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    data.passiveActivities.push({
      id: makeId("pact"),
      name,
      level: parseInt(lvlIn.value, 10) || 0,
      poPerCycle: neutralCheck.checked ? 0 : parseInt(poIn.value, 10) || 0,
      neutral: neutralCheck.checked,
      notes: "",
    });
    await ctx.save();
    ctx.refresh();
  });

  if (data.passiveActivities.length === 0) {
    card.createEl("p", { text: "Nenhuma atividade passiva cadastrada.", cls: "sbt-muted" });
    return;
  }

  for (const act of data.passiveActivities) {
    if (editingIds.has(act.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: Comercialização", act.name);
      const eLvl = labeledInput(eGrid, "Nível", "number", "Ex: 1", String(act.level));
      const ePo = labeledInput(eGrid, "PO por Ciclo", "number", "Ex: 50", String(act.poPerCycle));

      const nWrap = eGrid.createDiv({ cls: "sbt-field sbt-field-end" });
      const nLbl = nWrap.createEl("label", { cls: "sbt-checkbox-label" });
      const nChk = nLbl.createEl("input", { type: "checkbox" });
      nChk.checked = act.neutral;
      nLbl.appendText(" Neutro");

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => {
        toggleEdit(act.id, ctx.refresh);
      });
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        act.name = eName.value.trim() || act.name;
        act.level = parseInt(eLvl.value, 10) || 1;
        act.neutral = nChk.checked;
        act.poPerCycle = nChk.checked ? 0 : parseInt(ePo.value, 10) || 0;
        editingIds.delete(act.id);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const row = item.createDiv({ cls: "sbt-row-gap" });
    row.createEl("strong", { text: `${act.name} (Nv ${act.level})` });
    const poText = act.neutral ? "Neutro (0 PO/ciclo)" : `${act.poPerCycle >= 0 ? "+" : ""}${act.poPerCycle} PO/ciclo`;
    row.createEl("span", { text: poText, cls: "sbt-badge" });

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => {
      toggleEdit(act.id, ctx.refresh);
    });
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.passiveActivities = data.passiveActivities.filter((a) => a.id !== act.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderRoutesSection(container: HTMLElement, ctx: TabContext) {
  const { data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Rotas Comerciais & Tributos" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome da Rota", "text", "Ex: Estrada Real do Norte");
  const tribIn = labeledInput(form, "Tributo por Ciclo (PO)", "number", "Ex: 100");
  const rLvlIn = labeledInput(form, "Nível da Estrada", "number", "Ex: 1");
  const secIn = labeledInput(form, "Nível de Segurança", "number", "Ex: 1");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ Rota", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    data.routes.push({
      id: makeId("route"),
      name,
      tributePerCyclePO: parseInt(tribIn.value, 10) || 0,
      routeLevel: parseInt(rLvlIn.value, 10) || 0,
      securityLevel: parseInt(secIn.value, 10) || 0,
      notes: "",
    });
    addHistory(data, "bastiao", `Rota adicionada: ${name}`);
    await ctx.save();
    ctx.refresh();
  });

  if (data.routes.length === 0) {
    card.createEl("p", { text: "Nenhuma rota cadastrada.", cls: "sbt-muted" });
    return;
  }

  for (const rt of data.routes) {
    if (editingIds.has(rt.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome da Rota", "text", "Ex: Estrada Real", rt.name);
      const eTrib = labeledInput(eGrid, "Tributo (PO/ciclo)", "number", "Ex: 100", String(rt.tributePerCyclePO));
      const eRLvl = labeledInput(eGrid, "Nível da Estrada", "number", "Ex: 1", String(rt.routeLevel));
      const eSec = labeledInput(eGrid, "Nível de Segurança", "number", "Ex: 1", String(rt.securityLevel));

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => {
        toggleEdit(rt.id, ctx.refresh);
      });
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        rt.name = eName.value.trim() || rt.name;
        rt.tributePerCyclePO = parseInt(eTrib.value, 10) || 0;
        rt.routeLevel = parseInt(eRLvl.value, 10) || 1;
        rt.securityLevel = parseInt(eSec.value, 10) || 1;
        editingIds.delete(rt.id);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const row = item.createDiv({ cls: "sbt-row-gap" });
    row.createEl("strong", { text: rt.name });
    row.createEl("span", { text: `+${rt.tributePerCyclePO} PO/ciclo`, cls: "sbt-badge sbt-badge-accent" });
    row.createEl("span", { text: `Estrada Nv ${rt.routeLevel} | Segurança Nv ${rt.securityLevel}`, cls: "sbt-badge" });

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => {
      toggleEdit(rt.id, ctx.refresh);
    });
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.routes = data.routes.filter((r) => r.id !== rt.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}
