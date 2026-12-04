import { App, TFile, TFolder, normalizePath } from "obsidian";
import {
  BastionActivity,
  BastionData,
  CalendarDayEntry,
  ImportantNpc,
  MassCombatGroup,
  PartyMember,
  SandboxSettings,
  UnitGroup,
} from "./types";
import {
  DEADLINES_AND_PRICES_REFERENCE_MD,
  MASS_COMBAT_REFERENCE_MD,
} from "./references";
import { DND5E_CONSULTA_DOCS } from "virtual:dnd5e-consulta-ptbr";

export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "-").trim() || "Sem Nome";
}

export function createDefaultBastionData(name: string, folderPath: string): BastionData {
  return {
    name,
    folderPath,
    currentDay: 1,
    totalDays: 105,
    fameLevel: 1,
    bastionLevel: 1,
    partyAvgLevel: 5,
    treasuryPO: 1000,
    inhabitants: {
      workers: 0,
      defenders: 0,
      otherCitizens: 0,
    },
    notes: "",
    rooms: [],
    passiveProductions: [],
    passiveActivities: [],
    routes: [],
    activities: [],
    calendarDays: [],
    partyMembers: [],
    importantNpcs: [],
    unitGroups: [],
    massGroups: [],
    history: [],
  };
}

export class BastionStorage {
  constructor(private app: App, private settings: SandboxSettings) {}

  updateSettings(settings: SandboxSettings) {
    this.settings = settings;
  }

  async ensureFolder(path: string): Promise<void> {
    const normalized = normalizePath(path);
    const parts = normalized.split("/").filter(Boolean);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(current);
      if (!existing) {
        await this.app.vault.createFolder(current);
      }
    }
  }

  async writeOrUpdateFile(path: string, content: string, previousPath?: string): Promise<TFile> {
    const normalized = normalizePath(path);
    const parentDir = normalized.split("/").slice(0, -1).join("/");
    if (parentDir) {
      await this.ensureFolder(parentDir);
    }

    if (previousPath) {
      const prevNormalized = normalizePath(previousPath);
      if (prevNormalized !== normalized) {
        const prevFile = this.app.vault.getAbstractFileByPath(prevNormalized);
        const targetExists = this.app.vault.getAbstractFileByPath(normalized);
        if (prevFile instanceof TFile && !targetExists) {
          // fileManager.renameFile preserva e atualiza [[links]] no cofre inteiro
          await this.app.fileManager.renameFile(prevFile, normalized);
          await this.app.vault.modify(prevFile, content);
          return prevFile;
        } else if (prevFile instanceof TFile && targetExists instanceof TFile) {
          await this.app.vault.trash(prevFile, true);
        }
      }
    }

    const existing = this.app.vault.getAbstractFileByPath(normalized);
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, content);
      return existing;
    }
    return await this.app.vault.create(normalized, content);
  }

  async ensureReferenceDocs(): Promise<void> {
    const refFolder = normalizePath(this.settings.referenceFolder);
    await this.ensureFolder(refFolder);
    await this.writeOrUpdateFile(
      `${refFolder}/Referência - Combate em Massa (Grupos Grandes).md`,
      MASS_COMBAT_REFERENCE_MD
    );
    await this.writeOrUpdateFile(
      `${refFolder}/Referência - Prazos e Preços de NPCs.md`,
      DEADLINES_AND_PRICES_REFERENCE_MD
    );
  }

  async ensureDnd5eDocs(
    overwrite = false
  ): Promise<{ created: number; updated: number; skipped: number }> {
    const baseFolder = normalizePath(this.settings.dnd5eFolder || "dnd5e-consulta-ptbr");
    const ensuredFolders = new Set<string>();
    const ensureFolderCached = async (folderPath: string) => {
      const normalized = normalizePath(folderPath);
      if (ensuredFolders.has(normalized)) return;
      await this.ensureFolder(normalized);
      ensuredFolders.add(normalized);
    };

    await ensureFolderCached(baseFolder);

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const doc of DND5E_CONSULTA_DOCS) {
      const targetPath = normalizePath(`${baseFolder}/${doc.path}`);
      const parentDir = targetPath.split("/").slice(0, -1).join("/");
      if (parentDir) {
        await ensureFolderCached(parentDir);
      }

      const existing = this.app.vault.getAbstractFileByPath(targetPath);
      if (existing instanceof TFile) {
        if (overwrite) {
          const current = await this.app.vault.read(existing);
          if (current !== doc.content) {
            await this.app.vault.modify(existing, doc.content);
            updated += 1;
          } else {
            skipped += 1;
          }
        } else {
          skipped += 1;
        }
      } else if (!existing) {
        await this.app.vault.create(targetPath, doc.content);
        created += 1;
      } else {
        skipped += 1;
      }
    }

    return { created, updated, skipped };
  }

  async listBastions(): Promise<string[]> {
    const root = normalizePath(this.settings.rootFolder);
    await this.ensureFolder(root);
    const folder = this.app.vault.getAbstractFileByPath(root);
    const names: string[] = [];
    if (folder instanceof TFolder) {
      for (const child of folder.children) {
        if (child instanceof TFolder && !child.name.startsWith("_")) {
          names.push(child.name);
        }
      }
    }
    if (names.length === 0) {
      names.push(this.settings.activeBastion || "Bastião Principal");
    }
    return names.sort((a, b) => a.localeCompare(b, "pt-BR"));
  }

  getBastionFolder(bastionName: string): string {
    return normalizePath(`${this.settings.rootFolder}/${sanitizeFileName(bastionName)}`);
  }

  async loadBastion(bastionName: string): Promise<BastionData> {
    const folder = this.getBastionFolder(bastionName);
    await this.ensureFolder(folder);
    await this.ensureFolder(`${folder}/Galeria`);

    const statePath = normalizePath(`${folder}/bastion-state.json`);
    const file = this.app.vault.getAbstractFileByPath(statePath);
    if (file instanceof TFile) {
      try {
        const raw = await this.app.vault.read(file);
        const parsed = JSON.parse(raw) as Partial<BastionData>;
        return {
          ...createDefaultBastionData(bastionName, folder),
          ...parsed,
          name: bastionName,
          folderPath: folder,
        };
      } catch (e) {
        console.error("Erro ao ler bastion-state.json:", e);
      }
    }

    const fresh = createDefaultBastionData(bastionName, folder);
    await this.saveBastion(fresh);
    return fresh;
  }

  async saveBastion(data: BastionData): Promise<void> {
    const folder = this.getBastionFolder(data.name);
    data.folderPath = folder;
    await this.ensureFolder(folder);
    const statePath = normalizePath(`${folder}/bastion-state.json`);
    await this.writeOrUpdateFile(statePath, JSON.stringify(data, null, 2));
    await this.syncOverviewNote(data);
  }

  async syncOverviewNote(data: BastionData): Promise<void> {
    const folder = data.folderPath;
    const totalHab =
      data.inhabitants.workers + data.inhabitants.defenders + data.inhabitants.otherCitizens;
    const md = `---
tipo: bastiao
dia_atual: ${data.currentDay}
ciclo_total: ${data.totalDays}
fama: ${data.fameLevel}
nivel_bastiao: ${data.bastionLevel}
po_tesouro: ${data.treasuryPO}
---

# ${data.name}

- **Dia da Campanha:** ${data.currentDay}/${data.totalDays}
- **Nível de Fama:** ${data.fameLevel} | **Nível do Bastião:** ${data.bastionLevel} | **Nível Médio do Grupo:** ${data.partyAvgLevel}
- **Tesouro (PO):** ${data.treasuryPO} PO
- **Habitantes (${totalHab}):** Trabalhadores: ${data.inhabitants.workers} | Defensores: ${data.inhabitants.defenders} | Outros: ${data.inhabitants.otherCitizens}

## Salas (${data.rooms.length})
${data.rooms.map((r) => `- **${r.name}**${r.isSpecial ? " *(Especial)*" : ""}: ${r.capacities || "-"}`).join("\n") || "_Nenhuma sala cadastrada._"}

## Produções Passivas (${data.passiveProductions.length})
${data.passiveProductions.map((p) => `- **${p.name}** (Nv ${p.level}): \`${p.formula}\` → ${p.unitName} (${p.unitValuePO} PO/un)`).join("\n") || "_Nenhuma produção passiva._"}

## Rotas (${data.routes.length})
${data.routes.map((rt) => `- **${rt.name}**: +${rt.tributePerCyclePO} PO/ciclo (Estrada Nv ${rt.routeLevel} / Segurança Nv ${rt.securityLevel})`).join("\n") || "_Nenhuma rota cadastrada._"}
`;
    await this.writeOrUpdateFile(`${folder}/00 - Painel do Bastião.md`, md);
  }

  async syncActivityNote(data: BastionData, activity: BastionActivity): Promise<string> {
    const fileName = sanitizeFileName(activity.title);
    const prevPath = activity.filePath;
    const path = normalizePath(`${data.folderPath}/Atividades/${fileName}.md`);
    activity.filePath = path;

    const npcLinks = activity.linkedNpcs.map((n) => `[[${n}]]`).join(", ");
    const playerLinks = activity.linkedPlayers.map((p) => `[[${p}]]`).join(", ");
    const extras = activity.extraDays.length > 0 ? activity.extraDays.join(", ") : "-";

    const md = `---
tipo: atividade-bastiao
status: ${activity.status}
dia_pedido: ${activity.orderDay}
dia_entrega: ${activity.deliveryDay}
dias_adicionais: [${activity.extraDays.join(", ")}]
investimento_po: ${activity.investedPO}
---

# ${activity.title}

- **Status:** ${activity.status}
- **Data do Pedido:** Dia ${activity.orderDay} ([[Dia ${activity.orderDay}]])
- **Data de Entrega:** Dia ${activity.deliveryDay} ([[Dia ${activity.deliveryDay}]])
- **Ocorrências Adicionais:** ${extras}
- **Valor Investido:** ${activity.investedPO} PO
- **NPCs Importantes:** ${npcLinks || "-"}
- **Jogadores:** ${playerLinks || "-"}

## Recursos Usados
${activity.resources.map((r) => `- ${r}`).join("\n") || "-"}

## Anotações
${activity.notes || ""}
`;
    await this.writeOrUpdateFile(path, md, prevPath);
    return path;
  }

  async syncCalendarDayNote(data: BastionData, entry: CalendarDayEntry): Promise<string> {
    const path = normalizePath(`${data.folderPath}/Calendário/Dia ${entry.day}.md`);
    entry.filePath = path;

    const orders = data.activities.filter((a) => a.orderDay === entry.day);
    const deliveries = data.activities.filter((a) => a.deliveryDay === entry.day);
    const extras = data.activities.filter((a) => a.extraDays.includes(entry.day));

    const formatLink = (a: BastionActivity) => `- [[${sanitizeFileName(a.title)}]] (${a.investedPO} PO)`;

    const md = `---
tipo: calendario-dia
dia: ${entry.day}
bastiao: "[[00 - Painel do Bastião|${data.name}]]"
---

# Dia ${entry.day} — ${data.name}

## Ações do Dia na Campanha
${entry.actions || "_Nenhuma ação registrada._"}

## Atividades Vinculadas a este Dia
### Pedidos Feitos
${orders.map(formatLink).join("\n") || "_Nenhum pedido neste dia._"}

### Entregas Previstas
${deliveries.map(formatLink).join("\n") || "_Nenhuma entrega neste dia._"}

### Ocorrências Adicionais
${extras.map(formatLink).join("\n") || "_Nenhuma ocorrência adicional neste dia._"}
`;
    await this.writeOrUpdateFile(path, md);
    return path;
  }

  async syncNpcNote(data: BastionData, npc: ImportantNpc): Promise<string> {
    const prevPath = npc.filePath;
    const path = normalizePath(`${data.folderPath}/NPCs/${sanitizeFileName(npc.name)}.md`);
    npc.filePath = path;
    const md = `---
tipo: npc-importante
nivel: ${npc.level}
profissao: "${npc.profession}"
---

# ${npc.name}

- **Nível:** ${npc.level}
- **Profissão:** ${npc.profession || "-"}

## Informações Gerais
${npc.notes || ""}
`;
    await this.writeOrUpdateFile(path, md, prevPath);
    return path;
  }

  async syncPartyMemberNote(data: BastionData, member: PartyMember): Promise<string> {
    const prevPath = member.filePath;
    const path = normalizePath(`${data.folderPath}/Personagens/${sanitizeFileName(member.name)}.md`);
    member.filePath = path;
    const md = `---
tipo: personagem-grupo
nivel: ${member.level}
funcao: "${member.role}"
---

# ${member.name}

- **Nível:** ${member.level}
- **Classe / Papel:** ${member.role || "-"}

## Notas
${member.notes || ""}
`;
    await this.writeOrUpdateFile(path, md, prevPath);
    return path;
  }

  async syncUnitGroupNote(data: BastionData, group: UnitGroup): Promise<string> {
    const prevPath = group.filePath;
    const path = normalizePath(`${data.folderPath}/Tropas/${sanitizeFileName(group.name)}.md`);
    group.filePath = path;
    const md = `---
tipo: grupo-habitantes
categoria: ${group.category}
quantidade: ${group.count}
---

# ${group.name}

- **Categoria:** ${group.category}
- **Quantidade:** ${group.count}

## Detalhes
${group.notes || ""}
`;
    await this.writeOrUpdateFile(path, md, prevPath);
    return path;
  }

  async syncMassGroupNote(data: BastionData, group: MassCombatGroup): Promise<string> {
    const prevPath = group.filePath;
    const path = normalizePath(`${data.folderPath}/Tropas/${sanitizeFileName(group.name)}.md`);
    group.filePath = path;
    const md = `---
tipo: grupo-grande-d20
homens: ${group.menCount}
tamanho: "${group.size}"
ca: ${group.ac}
atk: ${group.atk}
pv_atual: ${group.currentHp}
pv_max: ${group.maxHp}
dano: "${group.damageFormula}"
moral: ${group.morale}
deslocamento: "${group.speed}"
degradacao_pv: ${group.degradationThreshold}
---

# ${group.name} (Grupo Grande)

| Homens | TAM | CA | ATK | PV | Dano | Moral | Desl | Degradação |
|---:|---|---:|---:|---:|---|---:|---|---:|
| ${group.menCount} | ${group.size} | ${group.ac} | +${group.atk} | ${group.currentHp}/${group.maxHp} | ${group.damageFormula} | +${group.morale} | ${group.speed} | ${group.degradationThreshold} PV |

## Táticas Especiais
${group.tactics || ""}

## Notas
${group.notes || ""}
`;
    await this.writeOrUpdateFile(path, md, prevPath);
    return path;
  }

  listGalleryImages(data: BastionData): TFile[] {
    const galleryPath = normalizePath(`${data.folderPath}/Galeria`);
    const folder = this.app.vault.getAbstractFileByPath(galleryPath);
    const exts = new Set(["png", "jpg", "jpeg", "webp", "gif", "svg"]);
    const images: TFile[] = [];
    if (folder instanceof TFolder) {
      for (const child of folder.children) {
        if (child instanceof TFile && exts.has(child.extension.toLowerCase())) {
          images.push(child);
        }
      }
    }
    return images;
  }

  async openOrCreateNote(path: string, fallbackContent?: string): Promise<void> {
    const normalized = normalizePath(path);
    let file = this.app.vault.getAbstractFileByPath(normalized);
    if (!(file instanceof TFile) && fallbackContent !== undefined) {
      file = await this.writeOrUpdateFile(normalized, fallbackContent);
    }
    if (file instanceof TFile) {
      await this.app.workspace.getLeaf(false).openFile(file);
    }
  }
}
