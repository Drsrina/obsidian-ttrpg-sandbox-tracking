import { ItemView, Notice, TFile, WorkspaceLeaf, normalizePath } from "obsidian";
import { BundledMarkdownDoc, DND5E_CONSULTA_DOCS } from "virtual:dnd5e-consulta-ptbr";
import { BastionStorage } from "../storage";
import { SandboxSettings } from "../types";

export const VIEW_TYPE_DND5E_CONSULTA = "dnd5e-consulta-ptbr-view";

export class Dnd5eConsultaView extends ItemView {
  private searchQuery = "";
  private isSyncing = false;

  constructor(
    leaf: WorkspaceLeaf,
    private storage: BastionStorage,
    private getSettings: () => SandboxSettings
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_DND5E_CONSULTA;
  }

  getDisplayText(): string {
    return "D&D 5e Consulta (PT-BR)";
  }

  getIcon(): string {
    return "book-open";
  }

  async onOpen() {
    this.render();
  }

  render() {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass("sbt-root");

    const settings = this.getSettings();
    const baseFolder = normalizePath(settings.dnd5eFolder || "dnd5e-consulta-ptbr");

    // Cabeçalho separado do painel Sandbox & Bastiões
    const header = container.createDiv({ cls: "sbt-header" });
    const left = header.createDiv({ cls: "sbt-row-gap" });
    left.createEl("strong", { text: "Consulta D&D 5e (PT-BR)" });
    left.createEl("span", {
      text: `${DND5E_CONSULTA_DOCS.length} notas`,
      cls: "sbt-badge",
    });
    left.createEl("span", {
      text: `Pasta: ${baseFolder}`,
      cls: "sbt-badge sbt-badge-accent",
    });

    const right = header.createDiv({ cls: "sbt-row-gap" });

    const syncMissingBtn = right.createEl("button", {
      text: this.isSyncing ? "Sincronizando..." : "Criar Faltantes no Cofre",
    });
    syncMissingBtn.disabled = this.isSyncing;
    syncMissingBtn.addEventListener("click", async () => {
      await this.runSync(false);
    });

    const overwriteBtn = right.createEl("button", {
      text: "Restaurar Padrão",
    });
    overwriteBtn.disabled = this.isSyncing;
    overwriteBtn.addEventListener("click", async () => {
      await this.runSync(true);
    });

    // Barra de busca
    const searchCard = container.createDiv({ cls: "sbt-card" });
    const searchRow = searchCard.createDiv({ cls: "sbt-row-gap" });
    const searchInput = searchRow.createEl("input", {
      type: "text",
      placeholder: "Buscar por título, pasta ou texto (mín. 3 letras para conteúdo)...",
      cls: "sbt-input",
      value: this.searchQuery,
    });

    const body = container.createDiv({ cls: "sbt-body" });

    const renderList = () => {
      body.empty();
      const query = this.searchQuery.trim().toLowerCase();
      const searchContent = query.length >= 3;

      const filtered = query
        ? DND5E_CONSULTA_DOCS.filter(
            (doc) =>
              doc.path.toLowerCase().includes(query) ||
              (searchContent && doc.content.toLowerCase().includes(query))
          )
        : DND5E_CONSULTA_DOCS;

      if (filtered.length === 0) {
        const emptyCard = body.createDiv({ cls: "sbt-card" });
        emptyCard.createEl("p", {
          text: `Nenhum documento encontrado para "${this.searchQuery}".`,
          cls: "sbt-muted",
        });
        return;
      }

      const groups = new Map<string, BundledMarkdownDoc[]>();
      for (const doc of filtered) {
        const slashIdx = doc.path.indexOf("/");
        const folderName = slashIdx >= 0 ? doc.path.slice(0, slashIdx) : "Raiz";
        const list = groups.get(folderName);
        if (list) {
          list.push(doc);
        } else {
          groups.set(folderName, [doc]);
        }
      }

      for (const [folderName, docs] of groups.entries()) {
        const card = body.createDiv({ cls: "sbt-card" });
        const details = card.createEl("details", { cls: "sbt-dnd-folder" });
        if (query.length > 0 || groups.size <= 3) {
          details.open = true;
        }

        const summary = details.createEl("summary", { cls: "sbt-dnd-summary" });
        summary.createEl("strong", { text: folderName });
        summary.createEl("span", {
          text: `${docs.length} arquivo${docs.length === 1 ? "" : "s"}`,
          cls: "sbt-badge",
        });

        const grid = details.createDiv({ cls: "sbt-dnd-list" });
        for (const doc of docs) {
          const fileName = doc.path.split("/").pop() || doc.path;
          const fullPath = normalizePath(`${baseFolder}/${doc.path}`);
          const existsInVault = this.app.vault.getAbstractFileByPath(fullPath) instanceof TFile;

          const itemBtn = grid.createEl("button", {
            cls: `sbt-dnd-item ${existsInVault ? "" : "is-missing"}`,
            title: fullPath,
          });
          itemBtn.createEl("span", { text: fileName.replace(/\.md$/i, "") });
          if (!existsInVault) {
            itemBtn.createEl("span", { text: "novo", cls: "sbt-dnd-tag" });
          }

          itemBtn.addEventListener("click", async () => {
            await this.storage.openOrCreateNote(fullPath, doc.content);
            this.render();
          });
        }
      }
    };

    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value;
      renderList();
    });

    renderList();
  }

  private async runSync(overwrite: boolean) {
    if (this.isSyncing) return;
    this.isSyncing = true;
    this.render();

    try {
      const res = await this.storage.ensureDnd5eDocs(overwrite);
      if (overwrite) {
        new Notice(
          `Consulta D&D 5e: ${res.created} criados, ${res.updated} atualizados, ${res.skipped} sem alterações.`
        );
      } else {
        new Notice(
          `Consulta D&D 5e: ${res.created} criados no cofre (${res.skipped} já existiam).`
        );
      }
    } finally {
      this.isSyncing = false;
      this.render();
    }
  }
}
