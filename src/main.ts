import { Notice, Plugin, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, SandboxSettings } from "./types";
import { BastionStorage } from "./storage";
import { BastionTrackerView, VIEW_TYPE_BASTION_TRACKER } from "./ui/BastionTrackerView";
import { Dnd5eConsultaView, VIEW_TYPE_DND5E_CONSULTA } from "./ui/Dnd5eConsultaView";
import { SandboxSettingTab } from "./settings";

export default class SandboxBastionPlugin extends Plugin {
  settings: SandboxSettings = DEFAULT_SETTINGS;
  storage!: BastionStorage;

  async onload() {
    await this.loadSettings();
    this.storage = new BastionStorage(this.app, this.settings);

    if (this.settings.autoCreateReferenceDocs || this.settings.autoCreateDnd5eDocs) {
      this.app.workspace.onLayoutReady(async () => {
        if (this.settings.autoCreateReferenceDocs) {
          await this.storage.ensureReferenceDocs();
        }
        if (this.settings.autoCreateDnd5eDocs) {
          await this.storage.ensureDnd5eDocs(false);
        }
      });
    }

    this.registerView(
      VIEW_TYPE_BASTION_TRACKER,
      (leaf) =>
        new BastionTrackerView(
          leaf,
          this.storage,
          () => this.settings,
          async (next) => {
            this.settings = next;
            await this.saveSettings();
          }
        )
    );

    this.registerView(
      VIEW_TYPE_DND5E_CONSULTA,
      (leaf) =>
        new Dnd5eConsultaView(
          leaf,
          this.storage,
          () => this.settings
        )
    );

    this.addRibbonIcon("castle", "Abrir Sandbox & Bastion Tracker", () => {
      this.activateView();
    });

    this.addRibbonIcon("book-open", "Abrir Consulta D&D 5e (PT-BR)", () => {
      this.activateDnd5eView();
    });

    this.addCommand({
      id: "open-sandbox-bastion-tracker",
      name: "Abrir painel Sandbox & Bastion Tracker",
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: "open-dnd5e-consulta-ptbr",
      name: "Abrir Consulta D&D 5e (PT-BR)",
      callback: () => this.activateDnd5eView(),
    });

    this.addCommand({
      id: "generate-bastion-reference-docs",
      name: "Gerar/atualizar documentos de referência d20 no cofre",
      callback: async () => {
        await this.storage.ensureReferenceDocs();
        new Notice("Documentos de referência criados/atualizados no cofre!");
      },
    });

    this.addCommand({
      id: "generate-dnd5e-consulta-docs",
      name: "Gerar/sincronizar pasta dnd5e-consulta-ptbr no cofre",
      callback: async () => {
        const res = await this.storage.ensureDnd5eDocs(false);
        new Notice(`Consulta D&D 5e: ${res.created} arquivos criados (${res.skipped} já existiam).`);
      },
    });

    this.addSettingTab(new SandboxSettingTab(this.app, this));
  }

  async onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_BASTION_TRACKER);
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_DND5E_CONSULTA);
  }

  async activateView() {
    await this.activateLeafByType(VIEW_TYPE_BASTION_TRACKER);
  }

  async activateDnd5eView() {
    await this.activateLeafByType(VIEW_TYPE_DND5E_CONSULTA);
  }

  private async activateLeafByType(viewType: string) {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(viewType);

    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({
        type: viewType,
        active: true,
      });
    }

    if (leaf) {
      workspace.revealLeaf(leaf);
    }
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    if (this.storage) {
      this.storage.updateSettings(this.settings);
    }
  }
}
