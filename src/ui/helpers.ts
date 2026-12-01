import { App, Modal, TFile } from "obsidian";
import { BastionData, HistoryCategory } from "../types";

export function makeId(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function addHistory(
  data: BastionData,
  category: HistoryCategory,
  summary: string,
  links: string[] = []
) {
  const now = new Date();
  const realDate = now.toLocaleDateString("pt-BR");
  data.history.unshift({
    id: makeId("hist"),
    day: data.currentDay,
    realDate,
    category,
    summary,
    links,
  });
}

export function renderWikiLink(
  container: HTMLElement,
  app: App,
  targetName: string,
  sourcePath: string,
  label?: string
) {
  const clean = targetName.replace(/^\[\[|\]\]$/g, "").trim();
  if (!clean) return;
  const linkEl = container.createEl("a", {
    text: `[[${label || clean}]]`,
    cls: "sbt-wikilink",
    href: clean,
  });
  linkEl.addEventListener("click", (e) => {
    e.preventDefault();
    app.workspace.openLinkText(clean, sourcePath, false);
  });
}

export class PromptModal extends Modal {
  private result = "";

  constructor(
    app: App,
    private titleText: string,
    private placeholder: string,
    private onSubmit: (value: string) => void
  ) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: this.titleText });

    const input = contentEl.createEl("input", {
      type: "text",
      placeholder: this.placeholder,
      cls: "sbt-input sbt-full-width",
    });
    input.focus();
    input.addEventListener("input", () => {
      this.result = input.value;
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.submit();
      }
    });

    const btnRow = contentEl.createDiv({ cls: "sbt-row-end sbt-mt" });
    const cancelBtn = btnRow.createEl("button", { text: "Cancelar" });
    cancelBtn.addEventListener("click", () => this.close());

    const okBtn = btnRow.createEl("button", { text: "Confirmar", cls: "mod-cta" });
    okBtn.addEventListener("click", () => this.submit());
  }

  private submit() {
    const val = this.result.trim();
    if (val) {
      this.onSubmit(val);
      this.close();
    }
  }
}

export class ImagePreviewModal extends Modal {
  constructor(app: App, private file: TFile) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h3", { text: this.file.name });
    const src = this.app.vault.getResourcePath(this.file);
    contentEl.createEl("img", {
      attr: { src, alt: this.file.name },
      cls: "sbt-modal-img",
    });
  }
}
