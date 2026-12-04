import { App, PluginSettingTab, Setting } from "obsidian";
import SandboxBastionPlugin from "./main";

export class SandboxSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: SandboxBastionPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Configurações — Sandbox & Bastion Tracker" });

    new Setting(containerEl)
      .setName("Pasta raiz dos bastiões")
      .setDesc("Pasta no cofre onde cada bastião terá sua subpasta e notas.")
      .addText((text) =>
        text
          .setPlaceholder("Bastiões")
          .setValue(this.plugin.settings.rootFolder)
          .onChange(async (value) => {
            this.plugin.settings.rootFolder = value.trim() || "Bastiões";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Pasta de documentos de referência")
      .setDesc("Pasta onde ficam os arquivos Markdown de referência (Combate em Massa, Prazos e Preços).")
      .addText((text) =>
        text
          .setPlaceholder("Bastiões/_Referências")
          .setValue(this.plugin.settings.referenceFolder)
          .onChange(async (value) => {
            this.plugin.settings.referenceFolder = value.trim() || "Bastiões/_Referências";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Criar/atualizar notas de referência automaticamente")
      .setDesc("Gera os documentos de referência em Markdown ao iniciar o plugin.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoCreateReferenceDocs)
          .onChange(async (value) => {
            this.plugin.settings.autoCreateReferenceDocs = value;
            await this.plugin.saveSettings();
          })
      );

    containerEl.createEl("h3", { text: "Consulta D&D 5e (PT-BR)" });

    new Setting(containerEl)
      .setName("Pasta da Consulta D&D 5e (PT-BR)")
      .setDesc("Pasta no cofre onde toda a estrutura de pastas e arquivos .md de dnd5e-consulta-ptbr será criada.")
      .addText((text) =>
        text
          .setPlaceholder("dnd5e-consulta-ptbr")
          .setValue(this.plugin.settings.dnd5eFolder)
          .onChange(async (value) => {
            this.plugin.settings.dnd5eFolder = value.trim() || "dnd5e-consulta-ptbr";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Criar notas da Consulta D&D 5e automaticamente")
      .setDesc("Cria automaticamente as pastas e arquivos .md faltantes de dnd5e-consulta-ptbr ao iniciar o plugin (sem sobrescrever edições existentes).")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.autoCreateDnd5eDocs)
          .onChange(async (value) => {
            this.plugin.settings.autoCreateDnd5eDocs = value;
            await this.plugin.saveSettings();
          })
      );
  }
}
