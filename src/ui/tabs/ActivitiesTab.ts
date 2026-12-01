import { App, Notice } from "obsidian";
import { ActivityStatus, BastionActivity, BastionData } from "../../types";
import { BastionStorage, sanitizeFileName } from "../../storage";
import { addHistory, makeId, renderWikiLink } from "../helpers";

export interface ActivitiesTabContext {
  app: App;
  data: BastionData;
  storage: BastionStorage;
  save: () => Promise<void>;
  refresh: () => void;
}

const editingActivityIds = new Set<string>();

export function renderActivitiesTab(container: HTMLElement, ctx: ActivitiesTabContext) {
  const { app, data, storage } = ctx;

  // Formulário de Nova Atividade
  const formCard = container.createDiv({ cls: "sbt-card" });
  formCard.createEl("h3", { text: "Cadastrar Nova Atividade / Pedido" });

  const grid = formCard.createDiv({ cls: "sbt-grid-3" });
  const titleIn = makeTextInput(grid, "Título da Atividade", "Ex: Forjar Armadura / Construir Oficina");
  const orderIn = makeNumInput(grid, "Dia do Pedido", `Ex: ${data.currentDay}`);
  const deliveryIn = makeNumInput(grid, "Dia da Entrega", `Ex: ${data.currentDay + 7}`);
  const extrasIn = makeTextInput(grid, "Ocorrências Adicionais (dias)", "Ex: 103, 105");
  const poIn = makeNumInput(grid, "Valor Investido (PO)", "Ex: 250");
  const resIn = makeTextInput(grid, "Recursos Usados (vírgula)", "Ex: Ferro 10kg, Madeira");
  const npcsIn = makeTextInput(grid, "NPCs Vinculados (vírgula)", "Ex: Ferreiro Thrain");
  const playersIn = makeTextInput(grid, "Jogadores Vinculados (vírgula)", "Ex: Kael, Lyra");

  const notesWrap = formCard.createDiv({ cls: "sbt-mt" });
  notesWrap.createEl("label", { text: "Detalhes / Observações", cls: "sbt-label" });
  const notesIn = notesWrap.createEl("textarea", {
    cls: "sbt-textarea",
    placeholder: "Ex: Detalhes do pedido, condições de entrega, observações...",
  });

  const btnRow = formCard.createDiv({ cls: "sbt-row-end sbt-mt" });
  const addBtn = btnRow.createEl("button", { text: "+ Cadastrar Atividade", cls: "mod-cta" });
  addBtn.addEventListener("click", async () => {
    const title = titleIn.value.trim();
    if (!title) {
      new Notice("Informe o título da atividade.");
      return;
    }
    const extraDays = parseDays(extrasIn.value);
    const activity: BastionActivity = {
      id: makeId("act"),
      title,
      status: "ativa",
      orderDay: parseInt(orderIn.value, 10) || data.currentDay,
      deliveryDay: parseInt(deliveryIn.value, 10) || data.currentDay,
      extraDays,
      investedPO: parseInt(poIn.value, 10) || 0,
      resources: splitList(resIn.value),
      linkedNpcs: splitList(npcsIn.value),
      linkedPlayers: splitList(playersIn.value),
      notes: notesIn.value.trim(),
    };

    data.activities.unshift(activity);
    await storage.syncActivityNote(data, activity);
    addHistory(data, "atividade", `Atividade criada: ${title} (Entrega Dia ${activity.deliveryDay})`, [
      sanitizeFileName(title),
    ]);
    await ctx.save();
    new Notice(`Atividade "${title}" criada e vinculada no calendário!`);
    ctx.refresh();
  });

  // Lista de Atividades
  const listCard = container.createDiv({ cls: "sbt-card" });
  listCard.createEl("h3", { text: `Atividades Cadastradas (${data.activities.length})` });

  if (data.activities.length === 0) {
    listCard.createEl("p", { text: "Nenhuma atividade cadastrada ainda.", cls: "sbt-muted" });
    return;
  }

  for (const act of data.activities) {
    if (editingActivityIds.has(act.id)) {
      const box = listCard.createDiv({ cls: "sbt-edit-box" });
      const eGrid = box.createDiv({ cls: "sbt-grid-3" });
      const eTitle = makeTextInput(eGrid, "Título da Atividade", "Ex: Forjar Armadura", act.title);
      const eOrder = makeNumInput(eGrid, "Dia do Pedido", "Ex: 101", String(act.orderDay));
      const eDeliv = makeNumInput(eGrid, "Dia da Entrega", "Ex: 108", String(act.deliveryDay));
      const eExtra = makeTextInput(eGrid, "Ocorrências Adicionais", "Ex: 103, 105", act.extraDays.join(", "));
      const ePo = makeNumInput(eGrid, "Valor Investido (PO)", "Ex: 250", String(act.investedPO));
      const eRes = makeTextInput(eGrid, "Recursos Usados", "Ex: Ferro, Madeira", act.resources.join(", "));
      const eNpcs = makeTextInput(eGrid, "NPCs Vinculados", "Ex: Ferreiro Thrain", act.linkedNpcs.join(", "));
      const ePlay = makeTextInput(eGrid, "Jogadores Vinculados", "Ex: Kael, Lyra", act.linkedPlayers.join(", "));

      const eNotesWrap = box.createDiv({ cls: "sbt-mt" });
      eNotesWrap.createEl("label", { text: "Detalhes / Observações", cls: "sbt-label" });
      const eNotes = eNotesWrap.createEl("textarea", {
        cls: "sbt-textarea",
        placeholder: "Ex: Detalhes do pedido...",
      });
      eNotes.value = act.notes;

      const actRow = box.createDiv({ cls: "sbt-row-end sbt-mt" });
      actRow.createEl("button", { text: "Cancelar" }).addEventListener("click", () => {
        editingActivityIds.delete(act.id);
        ctx.refresh();
      });
      actRow.createEl("button", { text: "Salvar Alterações", cls: "mod-cta" }).addEventListener("click", async () => {
        act.title = eTitle.value.trim() || act.title;
        act.orderDay = parseInt(eOrder.value, 10) || act.orderDay;
        act.deliveryDay = parseInt(eDeliv.value, 10) || act.deliveryDay;
        act.extraDays = parseDays(eExtra.value);
        act.investedPO = parseInt(ePo.value, 10) || 0;
        act.resources = splitList(eRes.value);
        act.linkedNpcs = splitList(eNpcs.value);
        act.linkedPlayers = splitList(ePlay.value);
        act.notes = eNotes.value.trim();

        editingActivityIds.delete(act.id);
        await storage.syncActivityNote(data, act);
        await ctx.save();
        new Notice(`Atividade "${act.title}" atualizada!`);
        ctx.refresh();
      });
      continue;
    }

    const item = listCard.createDiv({ cls: "sbt-list-item-col" });
    const top = item.createDiv({ cls: "sbt-row-between" });

    const titleWrap = top.createDiv({ cls: "sbt-row-gap" });
    renderWikiLink(
      titleWrap,
      app,
      `${data.folderPath}/Atividades/${sanitizeFileName(act.title)}`,
      data.folderPath,
      act.title
    );
    titleWrap.createEl("span", {
      text: act.status.toUpperCase(),
      cls: `sbt-badge ${act.status === "concluida" ? "sbt-badge-success" : "sbt-badge-accent"}`,
    });
    titleWrap.createEl("span", { text: `${act.investedPO} PO`, cls: "sbt-badge" });

    const actions = top.createDiv({ cls: "sbt-row-gap" });
    actions.createEl("button", { text: "Editar" }).addEventListener("click", () => {
      editingActivityIds.add(act.id);
      ctx.refresh();
    });

    if (act.status === "ativa") {
      actions.createEl("button", { text: "Concluir", cls: "mod-cta" }).addEventListener("click", async () => {
        act.status = "concluida";
        await storage.syncActivityNote(data, act);
        addHistory(data, "atividade", `Atividade concluída: ${act.title}`, [sanitizeFileName(act.title)]);
        await ctx.save();
        ctx.refresh();
      });
    } else {
      actions.createEl("button", { text: "Reabrir" }).addEventListener("click", async () => {
        act.status = "ativa" as ActivityStatus;
        await storage.syncActivityNote(data, act);
        await ctx.save();
        ctx.refresh();
      });
    }

    actions.createEl("button", { text: "Remover", cls: "sbt-btn-danger" }).addEventListener("click", async () => {
      data.activities = data.activities.filter((a) => a.id !== act.id);
      await ctx.save();
      ctx.refresh();
    });

    const meta = item.createDiv({ cls: "sbt-muted sbt-mt-xs" });
    const extrasText = act.extraDays.length > 0 ? ` | Ocorrências: D${act.extraDays.join(", D")}` : "";
    meta.appendText(`Pedido: Dia ${act.orderDay} | Entrega: Dia ${act.deliveryDay}${extrasText}`);

    if (act.resources.length > 0) {
      item.createDiv({ text: `Recursos: ${act.resources.join(", ")}`, cls: "sbt-muted" });
    }

    if (act.linkedNpcs.length > 0 || act.linkedPlayers.length > 0) {
      const linksRow = item.createDiv({ cls: "sbt-row-gap sbt-mt-xs" });
      if (act.linkedNpcs.length > 0) {
        linksRow.createEl("span", { text: "NPCs:", cls: "sbt-muted" });
        for (const npc of act.linkedNpcs) {
          renderWikiLink(linksRow, app, npc, data.folderPath);
        }
      }
      if (act.linkedPlayers.length > 0) {
        linksRow.createEl("span", { text: "Jogadores:", cls: "sbt-muted" });
        for (const pl of act.linkedPlayers) {
          renderWikiLink(linksRow, app, pl, data.folderPath);
        }
      }
    }

    if (act.notes) {
      item.createDiv({ text: act.notes, cls: "sbt-note-preview" });
    }
  }
}

function makeTextInput(
  parent: HTMLElement,
  label: string,
  placeholder: string,
  initialValue = ""
): HTMLInputElement {
  const wrap = parent.createDiv({ cls: "sbt-field" });
  wrap.createEl("label", { text: label, cls: "sbt-label" });
  const input = wrap.createEl("input", { type: "text", placeholder, cls: "sbt-input" });
  if (initialValue !== "") input.value = initialValue;
  return input;
}

function makeNumInput(
  parent: HTMLElement,
  label: string,
  placeholder: string,
  initialValue = ""
): HTMLInputElement {
  const wrap = parent.createDiv({ cls: "sbt-field" });
  wrap.createEl("label", { text: label, cls: "sbt-label" });
  const input = wrap.createEl("input", { type: "number", placeholder, cls: "sbt-input" });
  if (initialValue !== "") input.value = initialValue;
  return input;
}

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseDays(raw: string): number[] {
  return raw
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !Number.isNaN(n) && n > 0);
}
