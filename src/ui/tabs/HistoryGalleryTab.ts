import { App } from "obsidian";
import { BastionData, HistoryCategory } from "../../types";
import { BastionStorage } from "../../storage";
import { ImagePreviewModal, addHistory, renderWikiLink } from "../helpers";

export interface HistoryGalleryContext {
  app: App;
  data: BastionData;
  storage: BastionStorage;
  save: () => Promise<void>;
  refresh: () => void;
}

export function renderHistoryGalleryTab(container: HTMLElement, ctx: HistoryGalleryContext) {
  renderHistorySection(container, ctx);
  renderGallerySection(container, ctx);
}

function renderHistorySection(container: HTMLElement, ctx: HistoryGalleryContext) {
  const { app, data } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Histórico de Acontecimentos" });

  const form = card.createDiv({ cls: "sbt-inline-form sbt-mb" });
  const catSel = form.createEl("select", { cls: "sbt-input" });
  const cats: Array<{ value: HistoryCategory; label: string }> = [
    { value: "bastiao", label: "Bastião" },
    { value: "atividade", label: "Atividade" },
    { value: "personagem", label: "Personagem" },
    { value: "npc", label: "NPC" },
    { value: "tropa", label: "Tropa" },
    { value: "outro", label: "Outro" },
  ];
  for (const c of cats) {
    catSel.createEl("option", { value: c.value, text: c.label });
  }
  const summaryIn = form.createEl("input", {
    type: "text",
    placeholder: "Descreva o acontecimento...",
    cls: "sbt-input",
  });
  const addBtn = form.createEl("button", { text: "+ Registrar", cls: "mod-cta" });
  addBtn.addEventListener("click", async () => {
    const txt = summaryIn.value.trim();
    if (!txt) return;
    addHistory(data, catSel.value as HistoryCategory, txt);
    await ctx.save();
    ctx.refresh();
  });

  if (data.history.length === 0) {
    card.createEl("p", { text: "Nenhum acontecimento registrado ainda.", cls: "sbt-muted" });
    return;
  }

  for (const h of data.history) {
    const item = card.createDiv({ cls: "sbt-list-item" });
    const left = item.createDiv({ cls: "sbt-row-gap" });
    left.createEl("span", { text: `Dia ${h.day}`, cls: "sbt-badge sbt-badge-accent" });
    left.createEl("span", { text: h.category, cls: "sbt-badge" });
    left.appendText(h.summary);
    for (const l of h.links) {
      renderWikiLink(left, app, l, data.folderPath);
    }
    left.createEl("span", { text: `(${h.realDate})`, cls: "sbt-muted" });
  }
}

function renderGallerySection(container: HTMLElement, ctx: HistoryGalleryContext) {
  const { app, data, storage } = ctx;
  const card = container.createDiv({ cls: "sbt-card" });
  card.createEl("h3", { text: "Galeria do Bastião (Cômodos, Grids & Desenhos)" });
  card.createEl("p", {
    text: `Coloque suas imagens (.png, .jpg, .webp, .svg) na pasta "${data.folderPath}/Galeria" para exibi-las aqui.`,
    cls: "sbt-muted",
  });

  const images = storage.listGalleryImages(data);
  if (images.length === 0) {
    card.createEl("p", { text: "Nenhuma imagem encontrada na pasta Galeria.", cls: "sbt-muted" });
    return;
  }

  const grid = card.createDiv({ cls: "sbt-gallery-grid" });
  for (const imgFile of images) {
    const tile = grid.createDiv({ cls: "sbt-gallery-tile" });
    const src = app.vault.getResourcePath(imgFile);
    const imgEl = tile.createEl("img", {
      attr: { src, alt: imgFile.name },
      cls: "sbt-gallery-img",
    });
    tile.createDiv({ text: imgFile.name, cls: "sbt-gallery-caption" });
    imgEl.addEventListener("click", () => {
      new ImagePreviewModal(app, imgFile).open();
    });
  }
}
