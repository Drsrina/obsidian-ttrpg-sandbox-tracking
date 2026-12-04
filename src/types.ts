export interface SandboxSettings {
  rootFolder: string;
  activeBastion: string;
  referenceFolder: string;
  autoCreateReferenceDocs: boolean;
  dnd5eFolder: string;
  autoCreateDnd5eDocs: boolean;
}

export const DEFAULT_SETTINGS: SandboxSettings = {
  rootFolder: "Bastiões",
  activeBastion: "Bastião Principal",
  referenceFolder: "Bastiões/_Referências",
  autoCreateReferenceDocs: true,
  dnd5eFolder: "dnd5e-consulta-ptbr",
  autoCreateDnd5eDocs: true,
};

export interface InhabitantCounts {
  workers: number;
  defenders: number;
  otherCitizens: number;
}

export interface BastionRoom {
  id: string;
  name: string;
  isSpecial: boolean;
  capacities: string;
  costPO: number;
  notes: string;
}

export interface PassiveProduction {
  id: string;
  name: string;
  level: number;
  formula: string;
  unitName: string;
  unitValuePO: number;
  setupCostPO: number;
  lastRollResult?: string;
  notes: string;
}

export interface PassiveActivity {
  id: string;
  name: string;
  level: number;
  poPerCycle: number;
  neutral: boolean;
  notes: string;
}

export interface TradeRoute {
  id: string;
  name: string;
  tributePerCyclePO: number;
  routeLevel: number;
  securityLevel: number;
  notes: string;
}

export type ActivityStatus = "ativa" | "concluida" | "cancelada";

export interface BastionActivity {
  id: string;
  title: string;
  status: ActivityStatus;
  orderDay: number;
  deliveryDay: number;
  extraDays: number[];
  investedPO: number;
  resources: string[];
  linkedNpcs: string[];
  linkedPlayers: string[];
  notes: string;
  filePath?: string;
}

export interface CalendarDayEntry {
  day: number;
  actions: string;
  filePath?: string;
}

export interface PartyMember {
  id: string;
  name: string;
  level: number;
  role: string;
  notes: string;
  filePath?: string;
}

export interface ImportantNpc {
  id: string;
  name: string;
  level: number;
  profession: string;
  notes: string;
  filePath?: string;
}

export type UnitGroupCategory =
  | "trabalhadores"
  | "guerreiros"
  | "sentinelas"
  | "patrulheiros"
  | "cidadaos";

export interface UnitGroup {
  id: string;
  name: string;
  category: UnitGroupCategory;
  count: number;
  notes: string;
  filePath?: string;
}

export interface MassCombatGroup {
  id: string;
  name: string;
  menCount: number;
  size: string;
  ac: number;
  atk: number;
  maxHp: number;
  currentHp: number;
  damageFormula: string;
  morale: number;
  speed: string;
  degradationThreshold: number;
  tactics: string;
  notes: string;
  filePath?: string;
}

export type HistoryCategory =
  | "atividade"
  | "personagem"
  | "npc"
  | "bastiao"
  | "tropa"
  | "outro";

export interface HistoryEntry {
  id: string;
  day: number;
  realDate: string;
  category: HistoryCategory;
  summary: string;
  links: string[];
}

export interface BastionData {
  name: string;
  folderPath: string;
  currentDay: number;
  totalDays: number;
  fameLevel: number;
  bastionLevel: number;
  partyAvgLevel: number;
  treasuryPO: number;
  inhabitants: InhabitantCounts;
  notes: string;
  rooms: BastionRoom[];
  passiveProductions: PassiveProduction[];
  passiveActivities: PassiveActivity[];
  routes: TradeRoute[];
  activities: BastionActivity[];
  calendarDays: CalendarDayEntry[];
  partyMembers: PartyMember[];
  importantNpcs: ImportantNpc[];
  unitGroups: UnitGroup[];
  massGroups: MassCombatGroup[];
  history: HistoryEntry[];
}
