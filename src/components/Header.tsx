import {
  Monitor,
  Moon,
  Printer,
  Settings,
  Sun,
  Download,
} from 'lucide-react';
import type { Match, TabId, Team, TournamentConfig } from '../types/tournament';
import { MODALITY_PRESETS } from '../utils/tournamentMath';

interface HeaderProps {
  config: TournamentConfig;
  teams: Team[];
  matches: Match[];
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenTelao: () => void;
  onOpenSettings: () => void;
  onExportJson: () => void;
}

const NAV_TABS: { id: TabId; label: string }[] = [
  { id: 'times', label: 'Times' },
  { id: 'marcar', label: 'Marcar Jogo' },
  { id: 'jogos', label: 'Jogos' },
  { id: 'tabela', label: 'Tabela' },
  { id: 'artilharia', label: 'Artilharia' },
  { id: 'matamata', label: 'Mata-mata' },
];

export function Header({
  config,
  teams,
  matches,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenTelao,
  onOpenSettings,
  onExportJson,
}: HeaderProps) {
  const realMatches = matches.filter((m) => !m.isBye);
  const pendingCount = realMatches.filter(
    (m) => m.status === 'agendado' || m.status === 'ao_vivo'
  ).length;
  const finishedMatches = realMatches.filter(
    (m) => (m.status === 'finalizado' || m.status === 'wo') && m.placar
  );
  const visibleTabs =
    config.formato === 'matamata'
      ? NAV_TABS.filter((t) => t.id !== 'tabela')
      : NAV_TABS;
  const totalGoals = finishedMatches.reduce(
    (sum, m) => sum + (m.placar ? m.placar.a + m.placar.b : 0),
    0
  );
  const avgGoals =
    finishedMatches.length > 0
      ? (totalGoals / finishedMatches.length).toFixed(2)
      : '0.00';

  // Best attack / Best defense across finished matches
  const teamGoalsFor: Record<string, number> = {};
  const teamGoalsAgainst: Record<string, number> = {};
  const teamPlayed: Record<string, number> = {};

  for (const m of finishedMatches) {
    if (!m.placar) continue;
    teamGoalsFor[m.timeAId] = (teamGoalsFor[m.timeAId] || 0) + m.placar.a;
    teamGoalsAgainst[m.timeAId] = (teamGoalsAgainst[m.timeAId] || 0) + m.placar.b;
    teamPlayed[m.timeAId] = (teamPlayed[m.timeAId] || 0) + 1;

    teamGoalsFor[m.timeBId] = (teamGoalsFor[m.timeBId] || 0) + m.placar.b;
    teamGoalsAgainst[m.timeBId] = (teamGoalsAgainst[m.timeBId] || 0) + m.placar.a;
    teamPlayed[m.timeBId] = (teamPlayed[m.timeBId] || 0) + 1;
  }

  let bestAttack = '—';
  let maxGf = -1;
  let bestDefense = '—';
  let minGa = Infinity;

  for (const team of teams) {
    if (!teamPlayed[team.id]) continue;
    const gf = teamGoalsFor[team.id] || 0;
    const ga = teamGoalsAgainst[team.id] || 0;
    if (gf > maxGf) {
      maxGf = gf;
      bestAttack = `${team.sigla} (${gf})`;
    }
    if (ga < minGa) {
      minGa = ga;
      bestDefense = `${team.sigla} (${ga})`;
    }
  }

  return (
    <div className="no-print">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-4 md:h-16 md:gap-8 md:px-6">
          <button
            type="button"
            onClick={() =>
              onSelectTab(config.formato === 'matamata' ? 'matamata' : 'tabela')
            }
            className="font-display shrink-0 truncate text-left text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-50 md:text-2xl"
          >
            {config.nomeTorneio || 'Interclasse'}
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-5 md:flex lg:gap-6"
          >
            {visibleTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'jogos' && pendingCount > 0 && (
                    <span className="font-mono-num ml-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      ({pendingCount})
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenTelao}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 md:min-h-[40px] md:px-4 md:text-sm"
            >
              <Monitor className="h-4 w-4" />
              <span>Modo Telão</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Sub-toolbar + Summary KPI Strip */}
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-4 py-3 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{MODALITY_PRESETS[config.modalidade].label}</span>
              <span aria-hidden="true">·</span>
              <span>
                {config.formato === 'matamata'
                  ? '100% Mata-mata'
                  : config.quantidadeGrupos === 1
                    ? 'Grupo Único'
                    : `${config.quantidadeGrupos} Grupos`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{teams.length} time(s)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Alternar tema claro ou escuro"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Escuro</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Claro</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onExportJson}
                className="hidden min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Backup</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="hidden min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:inline-flex"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Imprimir</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Configurações</span>
              </button>
            </div>
          </div>

          {/* 5-column Dashboard Summary Strip */}
          <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Jogos realizados
              </span>
              <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-slate-100">
                {finishedMatches.length}/{realMatches.length}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Gols marcados
              </span>
              <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-slate-100">
                {totalGoals}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Média por jogo
              </span>
              <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-slate-100">
                {avgGoals}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Melhor ataque
              </span>
              <span className="font-mono-num truncate text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {bestAttack}
              </span>
            </div>

            <div className="col-span-2 flex flex-col sm:col-span-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Melhor defesa
              </span>
              <span className="font-mono-num truncate text-lg font-bold text-slate-900 dark:text-slate-100">
                {bestDefense}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
