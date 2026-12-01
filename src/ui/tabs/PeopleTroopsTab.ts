import { App, Notice } from "obsidian";
import { BastionData, UnitGroupCategory } from "../../types";
import { BastionStorage, sanitizeFileName } from "../../storage";
import { MASS_COMBAT_TABLE } from "../../references";
import { halveDamageFormula, rollDiceExpression } from "../../dice";
import { addHistory, makeId, renderWikiLink } from "../helpers";

export interface PeopleTabContext {
  app: App;
  data: BastionData;
  storage: BastionStorage;
  save: () => Promise<void>;
  refresh: () => void;
}

const editingPeopleIds = new Set<string>();

function toggleEdit(id: string, refresh: () => void) {
  if (editingPeopleIds.has(id)) {
    editingPeopleIds.delete(id);
  } else {
    editingPeopleIds.add(id);
  }
  refresh();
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

export function renderPeopleTroopsTab(container: HTMLElement, ctx: PeopleTabContext) {
  renderPartySection(container, ctx);
  renderNpcSection(container, ctx);
  renderUnitGroupsSection(container, ctx);
  renderMassCombatSection(container, ctx);
}

function renderPartySection(container: HTMLElement, ctx: PeopleTabContext) {
  const { app, data, storage } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Personagens do Grupo" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome do Personagem", "text", "Ex: Kaelen");
  const lvlIn = labeledInput(form, "Nível", "number", `Ex: ${data.partyAvgLevel}`);
  const roleIn = labeledInput(form, "Classe / Papel", "text", "Ex: Paladino / Líder");
  const notesIn = labeledInput(form, "Notas Gerais", "text", "Ex: Responsável pelo quartel");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ Personagem", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    const member = {
      id: makeId("pc"),
      name,
      level: parseInt(lvlIn.value, 10) || 0,
      role: roleIn.value.trim(),
      notes: notesIn.value.trim(),
    };
    data.partyMembers.push(member);
    await storage.syncPartyMemberNote(data, member);
    addHistory(data, "personagem", `Personagem adicionado: ${name} (Nv ${member.level})`, [
      sanitizeFileName(name),
    ]);
    await ctx.save();
    ctx.refresh();
  });

  if (data.partyMembers.length === 0) {
    card.createEl("p", { text: "Nenhum personagem cadastrado.", cls: "sbt-muted" });
    return;
  }

  for (const pc of data.partyMembers) {
    if (editingPeopleIds.has(pc.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: Kaelen", pc.name);
      const eLvl = labeledInput(eGrid, "Nível", "number", "Ex: 5", String(pc.level));
      const eRole = labeledInput(eGrid, "Classe / Papel", "text", "Ex: Paladino", pc.role);
      const eNotes = labeledInput(eGrid, "Notas", "text", "Notas gerais", pc.notes);

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => toggleEdit(pc.id, ctx.refresh));
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        pc.name = eName.value.trim() || pc.name;
        pc.level = parseInt(eLvl.value, 10) || 1;
        pc.role = eRole.value.trim();
        pc.notes = eNotes.value.trim();
        editingPeopleIds.delete(pc.id);
        await storage.syncPartyMemberNote(data, pc);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv({ cls: "sbt-row-gap" });
    renderWikiLink(
      left,
      app,
      `${data.folderPath}/Personagens/${sanitizeFileName(pc.name)}`,
      data.folderPath,
      pc.name
    );
    left.createEl("span", { text: `Nv ${pc.level}`, cls: "sbt-badge" });
    if (pc.role) left.createEl("span", { text: pc.role, cls: "sbt-muted" });
    if (pc.notes) left.createEl("span", { text: `— ${pc.notes}`, cls: "sbt-muted" });

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => toggleEdit(pc.id, ctx.refresh));
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.partyMembers = data.partyMembers.filter((p) => p.id !== pc.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderNpcSection(container: HTMLElement, ctx: PeopleTabContext) {
  const { app, data, storage } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "NPCs Importantes" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome do NPC", "text", "Ex: Mestre Thrain");
  const lvlIn = labeledInput(form, "Nível", "number", "Ex: 4");
  const profIn = labeledInput(form, "Profissão", "text", "Ex: Ferreiro / Alquimista");
  const notesIn = labeledInput(form, "Informações Gerais", "text", "Ex: Leal ao grupo, cobra barato");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ NPC", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    const npc = {
      id: makeId("npc"),
      name,
      level: parseInt(lvlIn.value, 10) || 0,
      profession: profIn.value.trim(),
      notes: notesIn.value.trim(),
    };
    data.importantNpcs.push(npc);
    await storage.syncNpcNote(data, npc);
    addHistory(data, "npc", `NPC importante cadastrado: ${name} (${npc.profession || "sem profissão"})`, [
      sanitizeFileName(name),
    ]);
    await ctx.save();
    ctx.refresh();
  });

  if (data.importantNpcs.length === 0) {
    card.createEl("p", { text: "Nenhum NPC importante cadastrado.", cls: "sbt-muted" });
    return;
  }

  for (const npc of data.importantNpcs) {
    if (editingPeopleIds.has(npc.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: Mestre Thrain", npc.name);
      const eLvl = labeledInput(eGrid, "Nível", "number", "Ex: 4", String(npc.level));
      const eProf = labeledInput(eGrid, "Profissão", "text", "Ex: Ferreiro", npc.profession);
      const eNotes = labeledInput(eGrid, "Infos Gerais", "text", "Detalhes do NPC", npc.notes);

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => toggleEdit(npc.id, ctx.refresh));
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        npc.name = eName.value.trim() || npc.name;
        npc.level = parseInt(eLvl.value, 10) || 1;
        npc.profession = eProf.value.trim();
        npc.notes = eNotes.value.trim();
        editingPeopleIds.delete(npc.id);
        await storage.syncNpcNote(data, npc);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv({ cls: "sbt-row-gap" });
    renderWikiLink(
      left,
      app,
      `${data.folderPath}/NPCs/${sanitizeFileName(npc.name)}`,
      data.folderPath,
      npc.name
    );
    left.createEl("span", { text: `Nv ${npc.level}`, cls: "sbt-badge" });
    if (npc.profession) left.createEl("span", { text: npc.profession, cls: "sbt-badge sbt-badge-accent" });
    if (npc.notes) left.createEl("span", { text: npc.notes, cls: "sbt-muted" });

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => toggleEdit(npc.id, ctx.refresh));
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.importantNpcs = data.importantNpcs.filter((n) => n.id !== npc.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderUnitGroupsSection(container: HTMLElement, ctx: PeopleTabContext) {
  const { app, data, storage } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Fichas de Grupos de Trabalhadores, Pelotões & Cidadãos" });
  card.createEl("p", {
    text: `Totais gerais no Bastião — Trabalhadores: ${data.inhabitants.workers} | Defensores: ${data.inhabitants.defenders} | Outros Cidadãos: ${data.inhabitants.otherCitizens}`,
    cls: "sbt-muted",
  });

  const categories: Array<{ value: UnitGroupCategory; label: string }> = [
    { value: "trabalhadores", label: "Trabalhadores" },
    { value: "guerreiros", label: "Pelotão de Guerreiros" },
    { value: "sentinelas", label: "Pelotão de Sentinelas" },
    { value: "patrulheiros", label: "Pelotão de Patrulheiros" },
    { value: "cidadaos", label: "Outros Cidadãos" },
  ];

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome do Grupo / Pelotão", "text", "Ex: Pelotão da Muralha Norte");

  const catWrap = form.createDiv({ cls: "sbt-field" });
  catWrap.createEl("label", { text: "Categoria", cls: "sbt-label" });
  const catSel = catWrap.createEl("select", { cls: "sbt-input" });
  for (const c of categories) {
    catSel.createEl("option", { value: c.value, text: c.label });
  }

  const countIn = labeledInput(form, "Quantidade", "number", "Ex: 20");
  const notesIn = labeledInput(form, "Detalhes / Equipamento", "text", "Ex: Armadura de couro, arcos");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ Grupo/Pelotão", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    const grp = {
      id: makeId("grp"),
      name,
      category: catSel.value as UnitGroupCategory,
      count: parseInt(countIn.value, 10) || 0,
      notes: notesIn.value.trim(),
    };
    data.unitGroups.push(grp);
    await storage.syncUnitGroupNote(data, grp);
    addHistory(data, "tropa", `Grupo cadastrado: ${name} (${grp.count}x ${grp.category})`);
    await ctx.save();
    ctx.refresh();
  });

  if (data.unitGroups.length === 0) {
    card.createEl("p", { text: "Nenhum grupo/pelotão cadastrado.", cls: "sbt-muted" });
    return;
  }

  for (const grp of data.unitGroups) {
    if (editingPeopleIds.has(grp.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: Pelotão Norte", grp.name);

      const eCatWrap = eGrid.createDiv({ cls: "sbt-field" });
      eCatWrap.createEl("label", { text: "Categoria", cls: "sbt-label" });
      const eCat = eCatWrap.createEl("select", { cls: "sbt-input" });
      for (const c of categories) {
        const opt = eCat.createEl("option", { value: c.value, text: c.label });
        if (c.value === grp.category) opt.selected = true;
      }

      const eCount = labeledInput(eGrid, "Quantidade", "number", "Ex: 20", String(grp.count));
      const eNotes = labeledInput(eGrid, "Detalhes", "text", "Equipamento / função", grp.notes);

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => toggleEdit(grp.id, ctx.refresh));
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        grp.name = eName.value.trim() || grp.name;
        grp.category = eCat.value as UnitGroupCategory;
        grp.count = parseInt(eCount.value, 10) || 1;
        grp.notes = eNotes.value.trim();
        editingPeopleIds.delete(grp.id);
        await storage.syncUnitGroupNote(data, grp);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv({ cls: "sbt-row-gap" });
    renderWikiLink(
      left,
      app,
      `${data.folderPath}/Tropas/${sanitizeFileName(grp.name)}`,
      data.folderPath,
      grp.name
    );
    left.createEl("span", { text: grp.category, cls: "sbt-badge sbt-badge-accent" });
    left.createEl("span", { text: `${grp.count} membros`, cls: "sbt-badge" });
    if (grp.notes) left.createEl("span", { text: grp.notes, cls: "sbt-muted" });

    const actions = item.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => toggleEdit(grp.id, ctx.refresh));
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.unitGroups = data.unitGroups.filter((g) => g.id !== grp.id);
      await ctx.save();
      ctx.refresh();
    });
  }
}

function renderMassCombatSection(container: HTMLElement, ctx: PeopleTabContext) {
  const { app, data, storage } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Fichas de Grupos Grandes (Combate em Massa d20)" });

  const form = card.createDiv({ cls: "sbt-form-grid sbt-mb" });
  const nameIn = labeledInput(form, "Nome da Unidade", "text", "Ex: 1ª Companhia de Lanceiros");

  const scaleWrap = form.createDiv({ cls: "sbt-field" });
  scaleWrap.createEl("label", { text: "Escala de Tropas", cls: "sbt-label" });
  const scaleSel = scaleWrap.createEl("select", { cls: "sbt-input" });
  for (const row of MASS_COMBAT_TABLE) {
    scaleSel.createEl("option", {
      value: String(row.men),
      text: `${row.men} homens — ${row.size} (${row.hp} PV, ${row.damage})`,
    });
  }

  const tacticsIn = labeledInput(form, "Táticas Especiais", "text", "Ex: Parede de Escudos / Saraivada");

  const btnWrap = form.createDiv({ cls: "sbt-field sbt-field-end" });
  btnWrap.createEl("button", { text: "+ Grupo Grande", cls: "mod-cta" }).addEventListener("click", async () => {
    const name = nameIn.value.trim();
    if (!name) return;
    const men = parseInt(scaleSel.value, 10);
    const tpl = MASS_COMBAT_TABLE.find((r) => r.men === men) ?? MASS_COMBAT_TABLE[0];

    const mg = {
      id: makeId("mass"),
      name,
      menCount: tpl.men,
      size: tpl.size,
      ac: tpl.ac,
      atk: tpl.atk,
      maxHp: tpl.hp,
      currentHp: tpl.hp,
      damageFormula: tpl.damage,
      morale: tpl.morale,
      speed: tpl.speed,
      degradationThreshold: tpl.degradationHp,
      tactics: tacticsIn.value.trim(),
      notes: "",
    };

    data.massGroups.push(mg);
    await storage.syncMassGroupNote(data, mg);
    addHistory(data, "tropa", `Grupo Grande criado: ${name} (${mg.menCount} homens)`);
    await ctx.save();
    ctx.refresh();
  });

  if (data.massGroups.length === 0) {
    card.createEl("p", { text: "Nenhum Grupo Grande criado ainda.", cls: "sbt-muted" });
    return;
  }

  for (const mg of data.massGroups) {
    if (editingPeopleIds.has(mg.id)) {
      const box = card.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-form-grid" });
      const eName = labeledInput(eGrid, "Nome", "text", "Ex: 1ª Companhia", mg.name);
      const eMen = labeledInput(eGrid, "Homens", "number", "Ex: 8", String(mg.menCount));
      const eSize = labeledInput(eGrid, "Tamanho", "text", "Ex: Enorme (3x3)", mg.size);
      const eAc = labeledInput(eGrid, "CA", "number", "Ex: 16", String(mg.ac));
      const eAtk = labeledInput(eGrid, "ATK (+)", "number", "Ex: 5", String(mg.atk));
      const eCurHp = labeledInput(eGrid, "PV Atual", "number", "Ex: 88", String(mg.currentHp));
      const eMaxHp = labeledInput(eGrid, "PV Máximo", "number", "Ex: 88", String(mg.maxHp));
      const eDmg = labeledInput(eGrid, "Dano", "text", "Ex: 8d6+8", mg.damageFormula);
      const eMor = labeledInput(eGrid, "Moral (+)", "number", "Ex: 2", String(mg.morale));
      const eSpd = labeledInput(eGrid, "Deslocamento", "text", "Ex: 9m", mg.speed);
      const eDeg = labeledInput(eGrid, "Limite Degradação (PV)", "number", "Ex: 44", String(mg.degradationThreshold));
      const eTac = labeledInput(eGrid, "Táticas", "text", "Ex: Parede de Escudos", mg.tactics);
      const eNotes = labeledInput(eGrid, "Notas", "text", "Observações adicionais", mg.notes);

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => toggleEdit(mg.id, ctx.refresh));
      actRow.createEl("button", { text: "Salvar", cls: "mod-cta" }).addEventListener("click", async () => {
        mg.name = eName.value.trim() || mg.name;
        mg.menCount = parseInt(eMen.value, 10) || mg.menCount;
        mg.size = eSize.value.trim() || mg.size;
        mg.ac = parseInt(eAc.value, 10) || mg.ac;
        mg.atk = parseInt(eAtk.value, 10) || 0;
        mg.currentHp = Math.max(0, parseInt(eCurHp.value, 10) || 0);
        mg.maxHp = Math.max(1, parseInt(eMaxHp.value, 10) || mg.maxHp);
        mg.damageFormula = eDmg.value.trim() || mg.damageFormula;
        mg.morale = parseInt(eMor.value, 10) || 0;
        mg.speed = eSpd.value.trim() || mg.speed;
        mg.degradationThreshold = parseInt(eDeg.value, 10) || Math.floor(mg.maxHp / 2);
        mg.tactics = eTac.value.trim();
        mg.notes = eNotes.value.trim();

        editingPeopleIds.delete(mg.id);
        await storage.syncMassGroupNote(data, mg);
        await ctx.save();
        ctx.refresh();
      });
      continue;
    }

    const isDegraded = mg.currentHp <= mg.degradationThreshold;
    const activeDamage = isDegraded ? halveDamageFormula(mg.damageFormula) : mg.damageFormula;

    const item = card.createDiv({ cls: `sbt-list-item-col ${isDegraded ? "sbt-degraded-box" : ""}` });
    const top = item.createDiv({ cls: "sbt-row-between" });

    const titleRow = top.createDiv({ cls: "sbt-row-gap" });
    renderWikiLink(
      titleRow,
      app,
      `${data.folderPath}/Tropas/${sanitizeFileName(mg.name)}`,
      data.folderPath,
      mg.name
    );
    titleRow.createEl("span", { text: `${mg.menCount} homens (${mg.size})`, cls: "sbt-badge" });
    titleRow.createEl("span", { text: `CA ${mg.ac} | ATK +${mg.atk} | DESL ${mg.speed}`, cls: "sbt-badge" });
    if (isDegraded) {
      titleRow.createEl("span", { text: "DEGRADADO (50% Dano)", cls: "sbt-badge sbt-badge-danger" });
    }

    const actions = top.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: `Teste Moral (1d20+${mg.morale})` }).addEventListener("click", () => {
      const res = rollDiceExpression(`1d20+${mg.morale}`);
      const passed = res.total >= 15;
      new Notice(
        `${mg.name} — Moral: ${res.detail} vs CD 15 → ${passed ? "MANTÉM A FORMAÇÃO!" : "QUEBRA DE MORAL (Pânico/Recuo)!"}`
      );
    });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => toggleEdit(mg.id, ctx.refresh));
    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.massGroups = data.massGroups.filter((m) => m.id !== mg.id);
      await ctx.save();
      ctx.refresh();
    });

    const hpRow = item.createDiv({ cls: "sbt-row-gap sbt-mt-xs" });
    hpRow.createEl("strong", { text: `PV: ${mg.currentHp} / ${mg.maxHp}` });
    hpRow.createEl("span", { text: `(Degradação ≤ ${mg.degradationThreshold} PV)`, cls: "sbt-muted" });
    hpRow.createEl("span", { text: `Dano atual: ${activeDamage}`, cls: "sbt-badge sbt-badge-accent" });

    for (const delta of [-11, -5, -1, 1, 5, 11]) {
      const btn = hpRow.createEl("button", { text: delta > 0 ? `+${delta}` : String(delta), cls: "sbt-btn-xs" });
      btn.addEventListener("click", async () => {
        mg.currentHp = Math.max(0, Math.min(mg.maxHp, mg.currentHp + delta));
        await storage.syncMassGroupNote(data, mg);
        await ctx.save();
        ctx.refresh();
      });
    }

    if (mg.tactics) {
      item.createDiv({ text: `Táticas: ${mg.tactics}`, cls: "sbt-muted sbt-mt-xs" });
    }
    if (mg.notes) {
      item.createDiv({ text: `Notas: ${mg.notes}`, cls: "sbt-muted" });
    }
  }
}
