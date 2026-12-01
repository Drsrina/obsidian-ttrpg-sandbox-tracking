# Sandbox & Bastion Tracker (Obsidian Plugin)

Plugin visual, modular e editável para **Obsidian** focado em **campanhas sandbox de RPG de mesa (TTRPG)** e gestão de **bastiões**, usando d20 / D&D 5.5 (2024) como base modular sem prender o mestre ou os jogadores a um único sistema.

---

## Funcionalidades

- **Múltiplos Bastiões:** gerencie quantos bastiões quiser dentro da pasta configurada (padrão `Bastiões/`), cada um com sua própria ficha, calendário, NPCs, tropas e galeria.
- **Bastião & Visão Geral:**
  - Contador rápido do dia atual da campanha (ex.: `Dia 101/105`), nível de fama, nível do bastião, nível médio do grupo e tesouro em PO.
  - Contadores de habitantes (Trabalhadores, Defensores, Outros Cidadãos).
  - Cadastro e edição de **Salas & Salas Especiais**, **Produções Passivas** (com rolador de dados integrado), **Atividades Passivas** (incluindo opção neutra) e **Rotas Comerciais**.
- **Calendário & Diário (4 modos de visualização):**
  - **Dia (Detalhado):** ações do dia + atividades vinculadas por data de pedido, entrega e ocorrências adicionais com `[[links]]` clicáveis.
  - **Colunas (7 dias):** visão semanal lado a lado.
  - **Tabela:** linha do tempo cronológica de dias com eventos.
  - **Calendário (30 dias):** grade tradicional em ciclos de 30 dias.
- **Atividades & Pedidos:** data do pedido, data de entrega, ocorrências adicionais, investimento em PO, recursos usados, NPCs e jogadores vinculados com `[[links]]`, além de conclusão/reabertura integrada ao histórico.
- **Pessoas & Tropas:**
  - Personagens do grupo e NPCs importantes (nome, nível, profissão e notas).
  - Grupos de trabalhadores e pelotões (Guerreiros, Sentinelas, Patrulheiros).
  - **Fichas de Grupos Grandes (Combate em Massa d20):** preenchimento pela tabela de escala (2, 3, 5, 8, 16, 32 homens), controle de PV com alerta automático de **Degradação (50% PV)** e redução de dano pela metade, além de botão para **Teste de Moral (`1d20 + MOR vs CD 15`)**.
- **Histórico & Galeria:** linha do tempo de acontecimentos e grade visual de imagens da pasta `Galeria/` do bastião.
- **Referências d20 Interativas:** tabelas de **Combate em Massa**, **Escala de Prazos** (rolagem automática) e **Preços Gerais de NPCs** (rolagem automática com modificadores de Urgência ×2, Risco Mortal +50% e Barganha).
- **Sincronização Nativa em Markdown:** cria e atualiza notas `.md` reais no cofre (`00 - Painel do Bastião.md`, `Atividades/`, `Calendário/`, `Personagens/`, `NPCs/`, `Tropas/` e `_Referências/`). Ao renomear um item editado, o arquivo `.md` correspondente é renomeado via `app.fileManager.renameFile`, evitando duplicatas e preservando `[[links]]`.

---

## Compatibilidade (Windows, Linux e Android)

- **Desktop (Windows e Linux):** totalmente compatível.
- **Mobile (Android):** compatível (`"isDesktopOnly": false` no `manifest.json`). O plugin utiliza apenas APIs nativas do Obsidian (`app.vault`, `app.fileManager`, `normalizePath`) e Web/DOM padrão — **sem dependências de Node.js ou Electron** em tempo de execução.

---

## Desenvolvimento e Build

Requer **Node.js** (v18+ recomendado).

```bash
npm install
npm run dev     # compila em modo watch
npm run build   # verifica tipos TypeScript e gera main.js de produção
```

---

## Instalação em um Cofre do Obsidian

### Desktop (Windows / Linux)
Copie os arquivos `manifest.json`, `main.js` e `styles.css` para:
`<seu-cofre>/.obsidian/plugins/obsidian-sandbox-bastion-tracker/`

Ou crie um link simbólico/junction para a pasta do repositório após rodar `npm run build`:
- **Windows (PowerShell):**
  ```powershell
  cmd /c mklink /J "<seu-cofre>\.obsidian\plugins\obsidian-sandbox-bastion-tracker" "<caminho-do-repositorio>"
  ```
- **Linux:**
  ```bash
  ln -s "<caminho-do-repositorio>" "<seu-cofre>/.obsidian/plugins/obsidian-sandbox-bastion-tracker"
  ```

### Android
1. No computador, rode `npm run build`.
2. Copie (ou sincronize via Syncthing / Obsidian Sync / gerenciador de arquivos) os 3 arquivos gerados — `manifest.json`, `main.js` e `styles.css` — para:
   `<seu-cofre>/.obsidian/plugins/obsidian-sandbox-bastion-tracker/`
3. No Obsidian do Android, vá em **Configurações → Plugins da comunidade**, ative os plugins da comunidade e habilite **Sandbox & Bastion Tracker**.
