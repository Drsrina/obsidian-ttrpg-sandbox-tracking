import { App, Notice } from "obsidian";
import { BastionActivity, BastionData } from "../../types";
import { BastionStorage, sanitizeFileName } from "../../storage";
import { renderWikiLink } from "../helpers";

export type CalendarViewMode = "day" | "columns" | "table" | "month30";

export interface CalendarTabContext {
  app: App;
  data: BastionData;
  storage: BastionStorage;
  selectedDay: number;
  setSelectedDay: (day: number) => void;
  save: () => Promise<void>;
  refresh: () => void;
}

let currentViewMode: CalendarViewMode = "day";

export function renderCalendarTab(container: HTMLElement, ctx: CalendarTabContext) {
  const { data, selectedDay } = ctx;

  // Cabeçalho de Navegação + Seletor de Visualização
  const navCard = container.createDiv({ cls: "sbt-card" });
  const navRow = navCard.createDiv({ cls: "sbt-row-between" });
  navRow.createEl("h3", {
    text: `Calendário — Dia ${selectedDay} (Atual do grupo: ${data.currentDay}/${data.totalDays})`,
  });

  const controls = navRow.createDiv({ cls: "sbt-row-gap" });
  controls.createEl("button", { text: "◀ Dia Anterior" }).addEventListener("click", () => {
    ctx.setSelectedDay(Math.max(1, selectedDay - 1));
    ctx.refresh();
  });
  controls.createEl("button", { text: `Ir para Atual (${data.currentDay})` }).addEventListener("click", () => {
    ctx.setSelectedDay(data.currentDay);
    ctx.refresh();
  });
  controls.createEl("button", { text: "Próximo Dia ▶" }).addEventListener("click", () => {
    ctx.setSelectedDay(selectedDay + 1);
    ctx.refresh();
  });

  const jumpInput = controls.createEl("input", {
    type: "number",
    cls: "sbt-input sbt-w-xs",
    placeholder: "Dia",
  });
  jumpInput.value = String(selectedDay);
  jumpInput.addEventListener("change", () => {
    const val = parseInt(jumpInput.value, 10);
    if (!Number.isNaN(val) && val >= 1) {
      ctx.setSelectedDay(val);
      ctx.refresh();
    }
  });

  // Seletor de Modo de Visualização
  const modeBar = navCard.createDiv({ cls: "sbt-row-gap sbt-mt" });
  modeBar.createEl("span", { text: "Visualização:", cls: "sbt-label" });
  const modes: Array<{ id: CalendarViewMode; label: string }> = [
    { id: "day", label: "Dia (Detalhado)" },
    { id: "columns", label: "Colunas (7 dias)" },
    { id: "table", label: "Tabela" },
    { id: "month30", label: "Calendário (30 dias)" },
  ];
  for (const m of modes) {
    const btn = modeBar.createEl("button", {
      text: m.label,
      cls: `sbt-tab-btn ${currentViewMode === m.id ? "is-active" : ""}`,
    });
    btn.addEventListener("click", () => {
      currentViewMode = m.id;
      ctx.refresh();
    });
  }

  // Renderiza o modo escolhido
  switch (currentViewMode) {
    case "day":
      renderDayStrip(navCard, ctx);
      renderDayEditorAndLinks(container, ctx);
      break;
    case "columns":
      renderColumnsView(container, ctx);
      renderDayEditorAndLinks(container, ctx);
      break;
    case "table":
      renderTableView(container, ctx);
      break;
    case "month30":
      renderMonth30View(container, ctx);
      renderDayEditorAndLinks(container, ctx);
      break;
  }
}

function getDayActivities(data: BastionData, day: number) {
  return {
    orders: data.activities.filter((a) => a.orderDay === day),
    deliveries: data.activities.filter((a) => a.deliveryDay === day),
    extras: data.activities.filter((a) => a.extraDays.includes(day)),
  };
}

function renderDayStrip(parent: HTMLElement, ctx: CalendarTabContext) {
  const { data, selectedDay } = ctx;
  const strip = parent.createDiv({ cls: "sbt-day-strip sbt-mt" });
  const startDay = Math.max(1, selectedDay - 3);
  const endDay = startDay + 13;
  for (let d = startDay; d <= endDay; d++) {
    const { orders, deliveries, extras } = getDayActivities(data, d);
    const hasActivity = orders.length + deliveries.length + extras.length > 0;
    const hasLog = data.calendarDays.some((c) => c.day === d && c.actions.trim().length > 0);
    const pill = strip.createEl("button", {
      text: `D${d}${hasActivity ? " •" : ""}`,
      cls: `sbt-day-pill ${d === selectedDay ? "is-selected" : ""} ${d === data.currentDay ? "is-today" : ""} ${hasLog ? "has-log" : ""}`,
    });
    pill.addEventListener("click", () => {
      ctx.setSelectedDay(d);
      ctx.refresh();
    });
  }
}

function renderColumnsView(container: HTMLElement, ctx: CalendarTabContext) {
  const { app, data, selectedDay } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  const header = card.createDiv({ cls: "sbt-row-between sbt-mb" });
  const startDay = Math.max(1, selectedDay - 1);
  header.createEl("h3", { text: `Visão em Colunas (Dias ${startDay} a ${startDay + 6})` });

  const nav = header.createDiv({ cls: "sbt-row-gap" });
  nav.createEl("button", { text: "◀ -7 dias" }).addEventListener("click", () => {
    ctx.setSelectedDay(Math.max(1, selectedDay - 7));
    ctx.refresh();
  });
  nav.createEl("button", { text: "+7 dias ▶" }).addEventListener("click", () => {
    ctx.setSelectedDay(selectedDay + 7);
    ctx.refresh();
  });

  const colsGrid = card.createDiv({ cls: "sbt-cal-columns" });
  for (let d = startDay; d < startDay + 7; d++) {
    const col = colsGrid.createDiv({
      cls: `sbt-cal-col ${d === selectedDay ? "is-selected" : ""} ${d === data.currentDay ? "is-today" : ""}`,
    });
    const colHead = col.createDiv({ cls: "sbt-cal-col-head" });
    const titleBtn = colHead.createEl("button", {
      text: `Dia ${d}${d === data.currentDay ? " (Atual)" : ""}`,
      cls: "sbt-btn-xs",
    });
    titleBtn.addEventListener("click", () => {
      ctx.setSelectedDay(d);
      ctx.refresh();
    });

    const entry = data.calendarDays.find((c) => c.day === d);
    if (entry && entry.actions.trim()) {
      col.createDiv({ text: entry.actions.trim(), cls: "sbt-cal-col-actions" });
    } else {
      col.createDiv({ text: "Sem ações", cls: "sbt-muted" });
    }

    const { orders, deliveries, extras } = getDayActivities(data, d);
    const listWrap = col.createDiv({ cls: "sbt-cal-col-events" });
    for (const a of orders) {
      const tag = listWrap.createDiv({ cls: "sbt-cal-tag sbt-tag-order" });
      tag.appendText("Pedido: ");
      renderWikiLink(tag, app, `${data.folderPath}/Atividades/${sanitizeFileName(a.title)}`, data.folderPath, a.title);
    }
    for (const a of deliveries) {
      const tag = listWrap.createDiv({ cls: "sbt-cal-tag sbt-tag-delivery" });
      tag.appendText("Entrega: ");
      renderWikiLink(tag, app, `${data.folderPath}/Atividades/${sanitizeFileName(a.title)}`, data.folderPath, a.title);
    }
    for (const a of extras) {
      const tag = listWrap.createDiv({ cls: "sbt-cal-tag sbt-tag-extra" });
      tag.appendText("Evento: ");
      renderWikiLink(tag, app, `${data.folderPath}/Atividades/${sanitizeFileName(a.title)}`, data.folderPath, a.title);
    }
  }
}

function renderTableView(container: HTMLElement, ctx: CalendarTabContext) {
  const { app, data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Tabela Cronológica de Dias & Atividades" });

  // Coleta todos os dias relevantes (dia atual, dias com log, dias com atividades)
  const daySet = new Set<number>([data.currentDay, ctx.selectedDay]);
  for (const c of data.calendarDays) {
    if (c.actions.trim()) daySet.add(c.day);
  }
  for (const a of data.activities) {
    daySet.add(a.orderDay);
    daySet.add(a.deliveryDay);
    for (const ex of a.extraDays) daySet.add(ex);
  }

  const sortedDays = Array.from(daySet).sort((a, b) => a - b);
  const table = card.createEl("table", { cls: "sbt-table" });
  const thead = table.createEl("thead").createEl("tr");
  for (const h of ["Dia", "Ações da Campanha", "Pedidos", "Entregas", "Ocorrências", "Ação"]) {
    thead.createEl("th", { text: h });
  }

  const tbody = table.createEl("tbody");
  for (const d of sortedDays) {
    const tr = tbody.createEl("tr");
    const dayCell = tr.createEl("td");
    dayCell.createEl("strong", { text: `Dia ${d}` });
    if (d === data.currentDay) {
      dayCell.createEl("span", { text: " Atual", cls: "sbt-badge sbt-badge-accent" });
    }

    const entry = data.calendarDays.find((c) => c.day === d);
    tr.createEl("td", { text: entry?.actions.trim() || "-" });

    const { orders, deliveries, extras } = getDayActivities(data, d);
    renderTableLinksCell(tr, app, data, orders);
    renderTableLinksCell(tr, app, data, deliveries);
    renderTableLinksCell(tr, app, data, extras);

    const actionTd = tr.createEl("td");
    actionTd.createEl("button", { text: "Editar", cls: "sbt-btn-xs" }).addEventListener("click", () => {
      ctx.setSelectedDay(d);
      currentViewMode = "day";
      ctx.refresh();
    });
  }
}

function renderTableLinksCell(
  tr: HTMLTableRowElement,
  app: App,
  data: BastionData,
  list: BastionActivity[]
) {
  const td = tr.createEl("td");
  if (list.length === 0) {
    td.setText("-");
    return;
  }
  list.forEach((a, idx) => {
    if (idx > 0) td.appendText(", ");
    renderWikiLink(td, app, `${data.folderPath}/Atividades/${sanitizeFileName(a.title)}`, data.folderPath, a.title);
  });
}

function renderMonth30View(container: HTMLElement, ctx: CalendarTabContext) {
  const { data, selectedDay } = ctx;
  const cycleIndex = Math.floor((selectedDay - 1) / 30);
  const startDay = cycleIndex * 30 + 1;
  const endDay = startDay + 29;

  const card = container.createDiv({ cls: "sbt-card" });
  const header = card.createDiv({ cls: "sbt-row-between sbt-mb" });
  header.createEl("h3", { text: `Calendário Tradicional — Ciclo ${cycleIndex + 1} (Dias ${startDay} a ${endDay})` });

  const nav = header.createDiv({ cls: "sbt-row-gap" });
  nav.createEl("button", { text: "◀ 30 dias" }).addEventListener("click", () => {
    ctx.setSelectedDay(Math.max(1, startDay - 30));
    ctx.refresh();
  });
  nav.createEl("button", { text: "30 dias ▶" }).addEventListener("click", () => {
    ctx.setSelectedDay(startDay + 30);
    ctx.refresh();
  });

  const grid = card.createDiv({ cls: "sbt-cal-month-grid" });
  for (let d = startDay; d <= endDay; d++) {
    const cell = grid.createDiv({
      cls: `sbt-cal-cell ${d === selectedDay ? "is-selected" : ""} ${d === data.currentDay ? "is-today" : ""}`,
    });
    const top = cell.createDiv({ cls: "sbt-row-between" });
    top.createEl("strong", { text: String(d) });

    const { orders, deliveries, extras } = getDayActivities(data, d);
    const dots = top.createDiv({ cls: "sbt-row-gap" });
    if (orders.length > 0) dots.createEl("span", { text: `P:${orders.length}`, cls: "sbt-mini-dot sbt-tag-order" });
    if (deliveries.length > 0) dots.createEl("span", { text: `E:${deliveries.length}`, cls: "sbt-mini-dot sbt-tag-delivery" });
    if (extras.length > 0) dots.createEl("span", { text: `O:${extras.length}`, cls: "sbt-mini-dot sbt-tag-extra" });

    const entry = data.calendarDays.find((c) => c.day === d);
    if (entry && entry.actions.trim()) {
      cell.createDiv({
        text: entry.actions.trim().slice(0, 60) + (entry.actions.trim().length > 60 ? "…" : ""),
        cls: "sbt-cal-cell-snippet",
      });
    }

    cell.addEventListener("click", () => {
      ctx.setSelectedDay(d);
      ctx.refresh();
    });
  }
}

function renderDayEditorAndLinks(container: HTMLElement, ctx: CalendarTabContext) {
  const { app, data, storage, selectedDay } = ctx;
  const entry = data.calendarDays.find((c) => c.day === selectedDay) ?? {
    day: selectedDay,
    actions: "",
  };

  const actionsCard = container.createDiv({ cls: "sbt-card" });
  const actHeader = actionsCard.createDiv({ cls: "sbt-row-between" });
  actHeader.createEl("h3", { text: `Ações da Campanha no Dia ${selectedDay}` });

  actHeader.createEl("button", { text: "Abrir Nota .md do Dia" }).addEventListener("click", async () => {
    const targetEntry = data.calendarDays.find((c) => c.day === selectedDay) ?? {
      day: selectedDay,
      actions: "",
    };
    const path = await storage.syncCalendarDayNote(data, targetEntry);
    await storage.openOrCreateNote(path);
  });

  const textarea = actionsCard.createEl("textarea", {
    cls: "sbt-textarea sbt-mt",
    placeholder: "Ex: Ações do grupo, eventos da sessão, acontecimentos do dia...",
  });
  textarea.value = entry.actions;

  const saveRow = actionsCard.createDiv({ cls: "sbt-row-end sbt-mt" });
  saveRow.createEl("button", { text: "Salvar Ações do Dia", cls: "mod-cta" }).addEventListener("click", async () => {
    let existing = data.calendarDays.find((c) => c.day === selectedDay);
    if (!existing) {
      existing = { day: selectedDay, actions: textarea.value };
      data.calendarDays.push(existing);
    } else {
      existing.actions = textarea.value;
    }
    await storage.syncCalendarDayNote(data, existing);
    await ctx.save();
    new Notice(`Dia ${selectedDay} salvo e sincronizado em Markdown.`);
    ctx.refresh();
  });

  const linkedCard = container.createDiv({ cls: "sbt-card" });
  linkedCard.createEl("h3", { text: `Atividades Vinculadas ao Dia ${selectedDay}` });

  const { orders, deliveries, extras } = getDayActivities(data, selectedDay);
  renderLinkedGroup(linkedCard, app, data, "Pedidos feitos hoje", orders);
  renderLinkedGroup(linkedCard, app, data, "Entregas previstas hoje", deliveries);
  renderLinkedGroup(linkedCard, app, data, "Ocorrências adicionais hoje", extras);
}

function renderLinkedGroup(
  parent: HTMLElement,
  app: App,
  data: BastionData,
  heading: string,
  list: BastionActivity[]
) {
  const section = parent.createDiv({ cls: "sbt-mt" });
  section.createEl("strong", { text: heading });
  if (list.length === 0) {
    section.createEl("p", { text: "Nenhuma.", cls: "sbt-muted" });
    return;
  }
  const ul = section.createEl("ul", { cls: "sbt-ul" });
  for (const act of list) {
    const li = ul.createEl("li");
    renderWikiLink(
      li,
      app,
      `${data.folderPath}/Atividades/${sanitizeFileName(act.title)}`,
      `${data.folderPath}/Calendário/Dia ${data.currentDay}.md`,
      act.title
    );
    li.appendText(` — ${act.investedPO} PO (${act.status})`);
  }
}
