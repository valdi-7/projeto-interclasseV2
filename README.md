<h1 align="center">⚽ Projeto Interclasse</h1>

<p align="center">
  Sistema web completo para gerenciar campeonatos escolares e interclasses — da súmula ao vivo no celular à projeção em telão.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
</p>

---

## 📌 Sobre o projeto

Evolução completa do sistema de gerenciamento de **interclasse escolar**. Pensado para funcionar com agilidade tanto no **celular do mesário na quadra** quanto em **monitores e projetores (Modo Telão)**, o sistema organiza times, agenda, súmula ao vivo, estatísticas individuais e chaveamentos eliminatórios com persistência local no navegador (`localStorage`) e backup em JSON.

---

## ✨ Funcionalidades

- [x] **Cadastro fixo de times e elencos** (nome, sigla, cor do uniforme, grupo, titulares e reservas)
- [x] **Validação anti-gato** (bloqueia atleta repetido no mesmo elenco ou em duas turmas diferentes)
- [x] **Suporte a múltiplas modalidades** (Futsal 5x5, Society 7x7, Vôlei 6x6, Basquete 5x5, Handebol 7x7 ou personalizado)
- [x] **Súmula ao vivo para mesários** (cronômetro em 2 tempos, placar rápido `+1 / -1`, cartões e botão de W.O.)
- [x] **Disciplina e suspensões automáticas** (alerta na escalação quando um atleta está suspenso por acúmulo de amarelos ou cartão vermelho)
- [x] **Artilharia e Goleiro Menos Vazado** (atribuição de autores dos gols, suporte a gol contra, média por jogo e *clean sheets*)
- [x] **Dois formatos de torneio:**
  - **Grupos + Mata-mata:** 1 a 4 grupos, gerador automático de confrontos (todos contra todos) e tabela estilo Brasileirão
  - **100% Mata-mata:** sorteio ou chaveamento direto de 2 a 16 times (Oitavas, Quartas, Semifinal, 3º lugar e Final) com folgas (*BYE*) automáticas
- [x] **Avanço automático e Pênaltis** no mata-mata sem interferir na tabela da fase de grupos
- [x] **Modo Telão / TV** em tela cheia com rotação automática entre jogos ao vivo, agenda, tabela, artilharia e chaveamento
- [x] **Tema Claro / Escuro manual**, **impressão** de boletins e **Exportar / Importar Backup JSON**
- [x] **Campeonato de exemplo** em 1 clique para testar todas as funcionalidades

---

## 🏆 Regras de Classificação

| Resultado | Pontos (padrão) |
| :-------: | :-------------: |
| Vitória   | 3               |
| Empate    | 1               |
| Derrota   | 0               |

**Critérios de desempate:** Pontos → Vitórias → Confronto Direto → Saldo de Gols → Gols Pró → Fair Play (menor pontuação de cartões) → Ordem alfabética.

*(As pontuações, duração dos tempos, número de grupos, classificados e limite de cartões para suspensão são configuráveis no painel **Configurações**).*

---

## 🛠️ Tecnologias

- **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Vite**
- **Lucide React** (ícones)
- **LocalStorage + JSON** (persistência local, backup e migração automática de dados legados)

---

## 📁 Estrutura do Projeto

```text
src/
├── components/
│   ├── Header.tsx             # Cabeçalho, resumo do torneio e barra de ações
│   ├── MobileNav.tsx          # Navegação inferior para celular
│   ├── TeamsTab.tsx           # Cadastro de times, elencos e validação anti-gato
│   ├── ScheduleTab.tsx        # Agendamento manual e gerador todos contra todos
│   ├── MatchesTab.tsx         # Agenda filtrável de partidas
│   ├── MatchConsoleModal.tsx  # Súmula ao vivo (cronômetro, gols, cartões, W.O., pênaltis)
│   ├── StandingsTab.tsx       # Tabelas de classificação por grupo
│   ├── StatsTab.tsx           # Artilharia e Goleiro Menos Vazado
│   ├── KnockoutTab.tsx        # Chaveamento mata-mata com avanço automático
│   ├── TelaoView.tsx          # Modo projeção para TV / telão
│   └── SettingsModal.tsx      # Regras do torneio, backup JSON e reset
├── hooks/
│   └── useTournamentStore.ts  # Estado global, tema e persistência no localStorage
├── types/
│   └── tournament.ts          # Tipagens do domínio
└── utils/
    └── tournamentMath.ts      # Motor de classificação, desempate, suspensões e chaves
```

---

## 🚀 Como rodar localmente

```bash
# 1. Clone o repositório
git clone https://github.com/valdi-7/projeto-interclasseV2.git

# 2. Entre na pasta do projeto
cd projeto-interclasseV2

# 3. Instale as dependências
npm install

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```
