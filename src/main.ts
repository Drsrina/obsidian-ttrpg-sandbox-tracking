import { Notice, Plugin, WorkspaceLeaf } from "obsidian";
import { DEFAULT_SETTINGS, SandboxSettings } from "./types";
import { BastionStorage } from "./storage";
import { BastionTrackerView, VIEW_TYPE_BASTION_TRACKER } from "./ui/BastionTrackerView";
import { SandboxSettingTab } from "./settings";

export default class SandboxBastionPlugin extends Plugin {
  settings: SandboxSettings = DEFAULT_SETTINGS;
  storage!: BastionStorage;

  async onload() {
    await this.loadSettings();
    this.storage = new BastionStorage(this.app, this.settings);

    if (this.settings.autoCreateReferenceDocs) {
      this.app.workspace.onLayoutReady(async () => {
        await this.storage.ensureReferenceDocs();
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

    this.addRibbonIcon("castle", "Abrir Sandbox & Bastion Tracker", () => {
      this.activateView();
    });

    this.addCommand({
      id: "open-sandbox-bastion-tracker",
      name: "Abrir painel Sandbox & Bastion Tracker",
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: "generate-bastion-reference-docs",
      name: "Gerar/atualizar documentos de referência d20 no cofre",
      callback: async () => {
        await this.storage.ensureReferenceDocs();
        new Notice("Documentos de referência criados/atualizados no cofre!");
      },
    });

    this.addSettingTab(new SandboxSettingTab(this.app, this));
  }

  async onunload() {
    this.app.workspace.detachLeavesOfType(VIEW_TYPE_BASTION_TRACKER);
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_BASTION_TRACKER);

    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({
        type: VIEW_TYPE_BASTION_TRACKER,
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
