export interface MassScaleRow {
  men: number;
  size: string;
  ac: number;
  atk: number;
  hp: number;
  damage: string;
  morale: number;
  speed: string;
  degradationHp: number;
  tacticsNote: string;
}

export const MASS_COMBAT_TABLE: MassScaleRow[] = [
  {
    men: 2,
    size: "Grande (2x2)",
    ac: 14,
    atk: 5,
    hp: 22,
    damage: "2d6+2",
    morale: 0,
    speed: "9m",
    degradationHp: 11,
    tacticsNote: "Degradação (11 PV)",
  },
  {
    men: 3,
    size: "Grande (2x2)",
    ac: 15,
    atk: 5,
    hp: 33,
    damage: "3d6+3",
    morale: 1,
    speed: "9m",
    degradationHp: 16,
    tacticsNote: "Degradação (16 PV)",
  },
  {
    men: 5,
    size: "Enorme (3x3)",
    ac: 15,
    atk: 5,
    hp: 55,
    damage: "5d6+5",
    morale: 1,
    speed: "9m",
    degradationHp: 27,
    tacticsNote: "Degradação (27 PV)",
  },
  {
    men: 8,
    size: "Enorme (3x3)",
    ac: 16,
    atk: 5,
    hp: 88,
    damage: "8d6+8",
    morale: 2,
    speed: "9m",
    degradationHp: 44,
    tacticsNote: "Degradação (44 PV)",
  },
  {
    men: 16,
    size: "Imenso (4x4)",
    ac: 16,
    atk: 5,
    hp: 176,
    damage: "16d6+16",
    morale: 4,
    speed: "9m",
    degradationHp: 88,
    tacticsNote: "Degradação (88 PV)",
  },
  {
    men: 32,
    size: "Colossal (6x6)",
    ac: 16,
    atk: 5,
    hp: 352,
    damage: "32d6+32",
    morale: 6,
    speed: "6m",
    degradationHp: 176,
    tacticsNote: "Parede de Escudos / Deg. (176 PV)",
  },
];

export interface DeadlineScaleRow {
  complexity: string;
  shortHours: string;
  mediumDays: string;
  longWeeks: string;
  examples: string;
}

export const DEADLINE_SCALE_TABLE: DeadlineScaleRow[] = [
  {
    complexity: "Trivial / Imediato",
    shortHours: "1d4",
    mediumDays: "1d4",
    longWeeks: "1d4",
    examples: "Entregar uma mensagem, investigar um rumor local, comprar suprimentos.",
  },
  {
    complexity: "Simples",
    shortHours: "1d6",
    mediumDays: "2d4",
    longWeeks: "2d6",
    examples: "Limpar um covil pequeno, escoltar um mercador, forjar um item comum.",
  },
  {
    complexity: "Moderado",
    shortHours: "1d8",
    mediumDays: "2d6",
    longWeeks: "3d6",
    examples: "Infiltrar-se em uma guilda, decifrar um tomo antigo, defender uma vila.",
  },
  {
    complexity: "Complexo",
    shortHours: "2d6",
    mediumDays: "3d6",
    longWeeks: "3d8",
    examples: "Reunir aliados para uma guerra, pesquisar uma magia nova, quebrar uma maldição.",
  },
  {
    complexity: "Épico / Extenso",
    shortHours: "2d8",
    mediumDays: "3d8",
    longWeeks: "4d10",
    examples: "Reconstruir uma fortaleza, erradicar um culto continental, viajar entre planos.",
  },
];

export interface NpcPriceRow {
  complexity: string;
  fastHours: string;
  shortDays: string;
  longWeeks: string;
  examples: string;
}

export const NPC_PRICE_TABLE: NpcPriceRow[] = [
  {
    complexity: "Trivial / Comum",
    fastHours: "1d4",
    shortDays: "2d4",
    longWeeks: "3d6",
    examples: "Guia local, carregador, mensageiro, ferreiro comum, taverna.",
  },
  {
    complexity: "Simples / Qualificado",
    fastHours: "2d4",
    shortDays: "2d6 * 5",
    longWeeks: "3d6 * 10",
    examples: "Guarda-costas mercenário, escriba, alquimista básico, transporte de barco.",
  },
  {
    complexity: "Moderado / Especialista",
    fastHours: "2d6 * 5",
    shortDays: "3d6 * 10",
    longWeeks: "3d8 * 25",
    examples: "Falsificador, detetive, conjuração de magias de 1º–2º círculo, armeiro mestre.",
  },
  {
    complexity: "Complexo / Raro",
    fastHours: "3d6 * 10",
    shortDays: "3d8 * 25",
    longWeeks: "4d10 * 50",
    examples: "Sábio arcano, assassino de guilda, conjuração de 3º–5º círculo, contrabandista.",
  },
  {
    complexity: "Épico / Exclusivo",
    fastHours: "3d8 * 50",
    shortDays: "4d10 * 100",
    longWeeks: "5d10 * 250",
    examples: "Arquimago (magias de 6º+ círculo), capitão de navio planar, mestre forjador mítico.",
  },
];

export const MASS_COMBAT_REFERENCE_MD = `---
data: 18/11/2026
tipo: entrega
tags: [regras, combate-em-massa, d20, referencia]
---

# Referência de Combate em Massa (Grupos Grandes)

Esta ficha simplificada agrupa múltiplos combatentes em uma única unidade tática para agilizar rolagens, controle de espaço e desgaste em combate no sistema d20.

## Tabela de Escala de Tropas

| HOMENS | TAM | CA | ATK | PV | DANO | MOR | DESL | TÁTICA / DEGRADAÇÃO |
|---:|---|---:|---:|---:|---|---:|---|---|
| 2 | Grande (2x2) | 14 | +5 | 22 | 2d6+2 | +0 | 9m | Degradação (11 PV) |
| 3 | Grande (2x2) | 15 | +5 | 33 | 3d6+3 | +1 | 9m | Degradação (16 PV) |
| 5 | Enorme (3x3) | 15 | +5 | 55 | 5d6+5 | +1 | 9m | Degradação (27 PV) |
| 8 | Enorme (3x3) | 16 | +5 | 88 | 8d6+8 | +2 | 9m | Degradação (44 PV) |
| 16 | Imenso (4x4) | 16 | +5 | 176 | 16d6+16 | +4 | 9m | Degradação (88 PV) |
| 32 | Colossal (6x6) | 16 | +5 | 352 | 32d6+32 | +6 | 6m | Parede de Escudos / Deg. (176 PV) |

## Regras de Funcionamento do Grupo

### 1. Ocupação e Movimento (TAM e DESL)
- **Espaço:** O grupo ocupa a área indicada no mapa, mas pode atravessar espaços estreitos reduzindo seu deslocamento pela metade (terreno difícil).
- **Flanqueamento:** Um grupo grande não pode ser flanqueado por criaturas individuais menores que ele, a menos que esteja cercado por outro grupo de tamanho igual ou superior.

### 2. Degradação de Força
- **Metade dos PV:** Quando os PV atuais do grupo caem para o valor indicado na coluna TÁTICA / DEGRADAÇÃO (50% do total), o dano de seus ataques é reduzido pela metade (arredondado para baixo nos dados e modificadores).
- **Exemplo:** Um grupo de 8 homens (88 PV) que cai para 44 PV passa a causar 4d6+4 de dano.

### 3. Moral (MOR)
- **Teste de Quebra:** Sempre que o grupo atingir o limite de Degradação ou perder seu comandante, o mestre rola \`1d20 + MOR\` contra CD 15.
- **Falha:** O grupo entra em pânico, perde a próxima ação e tenta recuar usando seu deslocamento máximo.

### 4. Vulnerabilidades e Resistências de Grupo
- **Ataques de Alvo Único:** Armas comuns ou magias que atingem apenas 1 alvo causam no máximo o equivalente aos PV de 1 soldado (11 de dano) por acerto, representando a morte de um único integrante.
- **Ataques de Área:** Magias ou efeitos em área (como Bola de Fogo ou sopro de dragão) causam dano total normalmente ao grupo.
- **Condições:** O grupo é imune a condições que afetam apenas um indivíduo (como agarrado, enfeitiçado ou derrubado), exceto se o efeito cobrir toda a área ocupada pela unidade.

### 5. Táticas Especiais (Exemplos)
- **Parede de Escudos:** Como ação bônus, o grupo reduz seu deslocamento pela metade para ganhar +2 na CA contra ataques frontais até o início do seu próximo turno.
- **Saraivada (Arqueiros):** Grupos à distância ignoram cobertura parcial ao disparar em arco, mas têm desvantagem contra alvos adjacentes (1,5m).
`;

export const DEADLINES_AND_PRICES_REFERENCE_MD = `---
tags: [regras, sandbox, prazos, precos, referencia]
---

# Referência de Prazos e Preços de NPCs

## Escala de Prazos (Dias / Horas / Semanas)

Para tornar os prazos mais consistentes e evitar resultados extremos, aumente a quantidade de dados conforme a escala de tempo aumenta.

| Nível de Complexidade | Escala Curta (Horas) | Escala Média (Dias) | Escala Longa (Semanas) | Exemplos de Objetivos |
|---|---|---|---|---|
| Trivial / Imediato | 1d4 (1–4h) | 1d4 (1–4d) | 1d4 (1–4 sem) | Entregar uma mensagem, investigar um rumor local, comprar suprimentos. |
| Simples | 1d6 (1–6h) | 2d4 (2–8d) | 2d6 (2–12 sem) | Limpar um covil pequeno, escoltar um mercador, forjar um item comum. |
| Moderado | 1d8 (1–8h) | 2d6 (2–12d) | 3d6 (3–18 sem) | Infiltrar-se em uma guilda, decifrar um tomo antigo, defender uma vila. |
| Complexo | 2d6 (2–12h) | 3d6 (3–18d) | 3d8 (3–24 sem) | Reunir aliados para uma guerra, pesquisar uma magia nova, quebrar uma maldição. |
| Épico / Extenso | 2d8 (2–16h) | 3d8 (3–24d) | 4d10 (4–40 sem) | Reconstruir uma fortaleza, erradicar um culto continental, viajar entre planos. |

## Tabela de Preços Gerais de NPCs (em PO)

| Complexidade / Especialização | Serviço Rápido (Horas) | Serviço Curto (Dias) | Serviço Extenso (Semanas) | Exemplos de Serviços de NPCs |
|---|---|---|---|---|
| Trivial / Comum | 1d4 PO (1–4 PO) | 2d4 PO (2–8 PO) | 3d6 PO (3–18 PO) | Guia local, carregador, mensageiro, ferreiro comum, taverna. |
| Simples / Qualificado | 2d4 PO (2–8 PO) | 2d6 × 5 PO (10–60 PO) | 3d6 × 10 PO (30–180 PO) | Guarda-costas mercenário, escriba, alquimista básico, transporte de barco. |
| Moderado / Especialista | 2d6 × 5 PO (10–60 PO) | 3d6 × 10 PO (30–180 PO) | 3d8 × 25 PO (75–600 PO) | Falsificador, detetive, conjuração de 1º–2º círculo, armeiro mestre. |
| Complexo / Raro | 3d6 × 10 PO (30–180 PO) | 3d8 × 25 PO (75–600 PO) | 4d10 × 50 PO (200–2.000 PO) | Sábio arcano, assassino de guilda, conjuração de 3º–5º círculo, contrabandista. |
| Épico / Exclusivo | 3d8 × 50 PO (150–1.200 PO) | 4d10 × 100 PO (400–4.000 PO) | 5d10 × 250 PO (1.250–12.500 PO) | Arquimago (6º+ círculo), capitão de navio planar, mestre forjador mítico. |

## Modificadores de Preço na Negociação
- **Urgência (Taxa de Pressa):** Dobra o resultado da rolagem.
- **Risco Mortal:** +50% no valor e parte do tesouro.
- **Barganha (Persuasão / Intimidação):** Sucesso (CD 15 comum/simples, CD 20 especialista/raro) remove 1 dado; falha crítica adiciona +1 dado.
- **Componentes Materiais:** Pagos à parte pelos jogadores.
`;
