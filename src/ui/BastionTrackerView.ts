import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import { BastionData, SandboxSettings } from "../types";
import { BastionStorage } from "../storage";
import { PromptModal } from "./helpers";
import { renderOverviewTab } from "./tabs/OverviewTab";
import { renderCalendarTab } from "./tabs/CalendarTab";
import { renderActivitiesTab } from "./tabs/ActivitiesTab";
import { renderPeopleTroopsTab } from "./tabs/PeopleTroopsTab";
import { renderHistoryGalleryTab } from "./tabs/HistoryGalleryTab";
import { renderReferencesTab } from "./tabs/ReferencesTab";

export const VIEW_TYPE_BASTION_TRACKER = "sandbox-bastion-tracker-view";

type TabId = "overview" | "calendar" | "activities" | "people" | "history" | "references";

export class BastionTrackerView extends ItemView {
  private activeTab: TabId = "overview";
  private bastionNames: string[] = [];
  private data: BastionData | null = null;
  private selectedDay = 1;

  constructor(
    leaf: WorkspaceLeaf,
    private storage: BastionStorage,
    private getSettings: () => SandboxSettings,
    private saveSettings: (next: SandboxSettings) => Promise<void>
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_BASTION_TRACKER;
  }

  getDisplayText(): string {
    return "Sandbox & Bastiões";
  }

  getIcon(): string {
    return "castle";
  }

  async onOpen() {
    await this.loadActiveBastion();
  }

  async loadActiveBastion() {
    const settings = this.getSettings();
    this.bastionNames = await this.storage.listBastions();
    const target = this.bastionNames.includes(settings.activeBastion)
      ? settings.activeBastion
      : this.bastionNames[0];

    if (target !== settings.activeBastion) {
      await this.saveSettings({ ...settings, activeBastion: target });
    }

    this.data = await this.storage.loadBastion(target);
    this.selectedDay = this.data.currentDay;
    this.render();
  }

  private saveCurrent = async () => {
    if (this.data) {
      await this.storage.saveBastion(this.data);
    }
  };

  render() {
    const container = this.containerEl.children[1] as HTMLElement;
    container.empty();
    container.addClass("sbt-root");

    if (!this.data) {
      container.createEl("p", { text: "Carregando bastião..." });
      return;
    }

    const data = this.data;

    // Cabeçalho principal
    const header = container.createDiv({ cls: "sbt-header" });
    const left = header.createDiv({ cls: "sbt-row-gap" });

    const bastionSel = left.createEl("select", { cls: "sbt-select-lg" });
    for (const name of this.bastionNames) {
      const opt = bastionSel.createEl("option", { value: name, text: name });
      if (name === data.name) opt.selected = true;
    }
    bastionSel.addEventListener("change", async () => {
      const settings = this.getSettings();
      await this.saveSettings({ ...settings, activeBastion: bastionSel.value });
      await this.loadActiveBastion();
    });

    const newBastionBtn = left.createEl("button", { text: "+ Novo Bastião" });
    newBastionBtn.addEventListener("click", () => {
      new PromptModal(this.app, "Criar Novo Bastião", "Nome do Bastião", async (name) => {
        const settings = this.getSettings();
        await this.storage.loadBastion(name);
        await this.saveSettings({ ...settings, activeBastion: name });
        await this.loadActiveBastion();
        new Notice(`Bastião "${name}" criado!`);
      }).open();
    });

    const openOverviewBtn = left.createEl("button", { text: "Abrir Nota .md" });
    openOverviewBtn.addEventListener("click", async () => {
      await this.storage.saveBastion(data);
      await this.storage.openOrCreateNote(`${data.folderPath}/00 - Painel do Bastião.md`);
    });

    // Controles rápidos do dia (ex: 101/105) e PO
    const right = header.createDiv({ cls: "sbt-row-gap" });
    const dayBadge = right.createDiv({ cls: "sbt-day-counter" });
    const minusDay = dayBadge.createEl("button", { text: "-1", cls: "sbt-btn-xs" });
    minusDay.addEventListener("click", async () => {
      data.currentDay = Math.max(1, data.currentDay - 1);
      this.selectedDay = data.currentDay;
      await this.saveCurrent();
      this.render();
    });

    dayBadge.createEl("strong", { text: `Dia ${data.currentDay}/${data.totalDays}` });

    const plusDay = dayBadge.createEl("button", { text: "+1", cls: "sbt-btn-xs" });
    plusDay.addEventListener("click", async () => {
      data.currentDay += 1;
      this.selectedDay = data.currentDay;
      await this.saveCurrent();
      this.render();
    });

    right.createEl("span", { text: `Fama ${data.fameLevel}`, cls: "sbt-badge" });
    right.createEl("span", { text: `${data.treasuryPO} PO`, cls: "sbt-badge sbt-badge-accent" });

    // Barra de Abas Modulares
    const tabsBar = container.createDiv({ cls: "sbt-tabs" });
    const tabs: Array<{ id: TabId; label: string }> = [
      { id: "overview", label: "Bastião & Visão Geral" },
      { id: "calendar", label: "Calendário & Diário" },
      { id: "activities", label: `Atividades (${data.activities.length})` },
      { id: "people", label: "Pessoas & Tropas" },
      { id: "history", label: "Histórico & Galeria" },
      { id: "references", label: "Referências d20" },
    ];

    for (const t of tabs) {
      const btn = tabsBar.createEl("button", {
        text: t.label,
        cls: `sbt-tab-btn ${this.activeTab === t.id ? "is-active" : ""}`,
      });
      btn.addEventListener("click", () => {
        this.activeTab = t.id;
        this.render();
      });
    }

    // Conteúdo da aba ativa
    const body = container.createDiv({ cls: "sbt-body" });
    const refresh = () => this.render();

    switch (this.activeTab) {
      case "overview":
        renderOverviewTab(body, { data, save: this.saveCurrent, refresh });
        break;
      case "calendar":
        renderCalendarTab(body, {
          app: this.app,
          data,
          storage: this.storage,
          selectedDay: this.selectedDay,
          setSelectedDay: (d) => {
            this.selectedDay = d;
          },
          save: this.saveCurrent,
          refresh,
        });
        break;
      case "activities":
        renderActivitiesTab(body, {
          app: this.app,
          data,
          storage: this.storage,
          save: this.saveCurrent,
          refresh,
        });
        break;
      case "people":
        renderPeopleTroopsTab(body, {
          app: this.app,
          data,
          storage: this.storage,
          save: this.saveCurrent,
          refresh,
        });
        break;
      case "history":
        renderHistoryGalleryTab(body, {
          app: this.app,
          data,
          storage: this.storage,
          save: this.saveCurrent,
          refresh,
        });
        break;
      case "references":
        renderReferencesTab(body, {
          storage: this.storage,
          settings: this.getSettings(),
        });
        break;
    }
  }
}
