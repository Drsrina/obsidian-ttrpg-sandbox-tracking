export interface DiceRollResult {
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  detail: string;
}

/**
 * Rola uma expressão simples no formato `NdX`, `NdX+M`, `NdX-M` ou `NdX * K`.
 */
export function rollDiceExpression(
  expression: string,
  variables: Record<string, number> = {}
): DiceRollResult {
  let clean = expression.trim();
  for (const [key, val] of Object.entries(variables)) {
    clean = clean.replace(new RegExp(`\\b${key}\\b`, "gi"), String(val));
  }

  // Suporta multiplicador opcional no final (ex: "2d6 * 5" ou "3d8 × 25")
  let multiplier = 1;
  const multMatch = clean.match(/^(.*?)\s*[*×x]\s*(\d+)\s*$/i);
  if (multMatch) {
    clean = multMatch[1].trim();
    multiplier = parseInt(multMatch[2], 10) || 1;
  }

  const diceRegex = /(\d+)d(\d+)/gi;
  const rolls: number[] = [];
  let sum = 0;

  const replaced = clean.replace(diceRegex, (_match, countStr, sidesStr) => {
    const count = Math.max(1, parseInt(countStr, 10));
    const sides = Math.max(2, parseInt(sidesStr, 10));
    let localSum = 0;
    for (let i = 0; i < count; i++) {
      const r = Math.floor(Math.random() * sides) + 1;
      rolls.push(r);
      localSum += r;
    }
    return String(localSum);
  });

  // Avalia apenas somas e subtrações de inteiros
  const tokens = replaced.replace(/\s+/g, "").match(/[+-]?\d+/g) ?? ["0"];
  for (const tok of tokens) {
    sum += parseInt(tok, 10) || 0;
  }

  const total = sum * multiplier;
  const rollList = rolls.length > 0 ? `[${rolls.join(", ")}]` : "[]";
  const multText = multiplier !== 1 ? ` × ${multiplier}` : "";
  const detail = `${expression} → ${rollList}${multText} = ${total}`;

  return {
    formula: expression,
    rolls,
    modifier: 0,
    total,
    detail,
  };
}

export function halveDamageFormula(formula: string): string {
  // Ex: "8d6+8" -> "4d6+4" (arredondado para baixo nos dados e modificadores)
  return formula.replace(/(\d+)d(\d+)([+-]\d+)?/i, (_m, cnt, sides, mod) => {
    const halfDice = Math.max(1, Math.floor(parseInt(cnt, 10) / 2));
    if (!mod) return `${halfDice}d${sides}`;
    const modNum = parseInt(mod, 10);
    const halfMod = Math.trunc(modNum / 2);
    const sign = halfMod >= 0 ? "+" : "";
    return `${halfDice}d${sides}${sign}${halfMod}`;
  });
}
