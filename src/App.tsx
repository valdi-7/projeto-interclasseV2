import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { Header } from './components/Header';
import { KnockoutTab } from './components/KnockoutTab';
import { MatchConsoleModal } from './components/MatchConsoleModal';
import { MatchesTab } from './components/MatchesTab';
import { MobileNav } from './components/MobileNav';
import { ScheduleTab } from './components/ScheduleTab';
import { SettingsModal } from './components/SettingsModal';
import { StandingsTab } from './components/StandingsTab';
import { StatsTab } from './components/StatsTab';
import { TeamsTab } from './components/TeamsTab';
import { TelaoView } from './components/TelaoView';
import { useTournamentStore } from './hooks/useTournamentStore';
import type { Match, TabId } from './types/tournament';
import {
  calculateDisciplinaryMap,
  calculateGoalkeepers,
  calculateScorers,
  calculateStandings,
} from './utils/tournamentMath';

export default function App() {
  const {
    state,
    theme,
    toasts,
    toggleTheme,
    dismissToast,
    saveTeam,
    deleteTeam,
    saveMatch,
    deleteMatch,
    addMatchesBulk,
    replaceKnockoutMatches,
    updateConfig,
    loadSampleData,
    resetTournament,
    exportJson,
    importJson,
  } = useTournamentStore();

  const [activeTab, setActiveTab] = useState<TabId>('tabela');
  const [consoleMatchId, setConsoleMatchId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showTelao, setShowTelao] = useState(false);

  const { config, teams, matches } = state;

  useEffect(() => {
    document.title = config.nomeTorneio || 'Projeto Interclasse';
  }, [config.nomeTorneio]);

  useEffect(() => {
    if (config.formato === 'matamata' && activeTab === 'tabela') {
      setActiveTab('matamata');
    }
  }, [config.formato, activeTab]);

  const standings = useMemo(
    () => calculateStandings(teams, matches, config),
    [teams, matches, config]
  );

  const scorers = useMemo(
    () => calculateScorers(teams, matches),
    [teams, matches]
  );

  const goalkeepers = useMemo(
    () => calculateGoalkeepers(teams, matches),
    [teams, matches]
  );

  const disciplinaryMap = useMemo(
    () => calculateDisciplinaryMap(teams, matches, config),
    [teams, matches, config]
  );

  const pendingCount = useMemo(
    () =>
      matches.filter(
        (m) => !m.isBye && (m.status === 'agendado' || m.status === 'ao_vivo')
      ).length,
    [matches]
  );

  const consoleMatch: Match | null = useMemo(
    () => matches.find((m) => m.id === consoleMatchId) ?? null,
    [matches, consoleMatchId]
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 transition-colors dark:bg-[#090E1A] dark:text-slate-100">
      <Header
        config={config}
        teams={teams}
        matches={matches}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenTelao={() => setShowTelao(true)}
        onOpenSettings={() => setShowSettings(true)}
        onExportJson={exportJson}
      />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 md:px-6 md:pb-12">
        {activeTab === 'times' && (
          <TeamsTab
            teams={teams}
            config={config}
            onSaveTeam={saveTeam}
            onDeleteTeam={deleteTeam}
            onLoadSample={loadSampleData}
          />
        )}

        {activeTab === 'marcar' && (
          <ScheduleTab
            teams={teams}
            matches={matches}
            config={config}
            disciplinaryMap={disciplinaryMap}
            onSaveMatch={saveMatch}
            onAddMatchesBulk={addMatchesBulk}
            onGoToTeams={() => setActiveTab('times')}
            onGoToMatches={() => setActiveTab('jogos')}
            onGoToKnockout={() => setActiveTab('matamata')}
          />
        )}

        {activeTab === 'jogos' && (
          <MatchesTab
            matches={matches}
            teams={teams}
            config={config}
            disciplinaryMap={disciplinaryMap}
            onOpenConsole={(m) => setConsoleMatchId(m.id)}
            onDeleteMatch={deleteMatch}
            onGoToSchedule={() => setActiveTab('marcar')}
          />
        )}

        {activeTab === 'tabela' && config.formato !== 'matamata' && (
          <StandingsTab
            standings={standings}
            config={config}
            onGoToTeams={() => setActiveTab('times')}
          />
        )}

        {activeTab === 'artilharia' && (
          <StatsTab scorers={scorers} goalkeepers={goalkeepers} />
        )}

        {activeTab === 'matamata' && (
          <KnockoutTab
            teams={teams}
            matches={matches}
            standings={standings}
            config={config}
            onReplaceKnockout={replaceKnockoutMatches}
            onOpenConsole={(m) => setConsoleMatchId(m.id)}
            onUpdateConfig={updateConfig}
            onGoToTeams={() => setActiveTab('times')}
          />
        )}
      </main>

      <MobileNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingCount={pendingCount}
        showStandings={config.formato !== 'matamata'}
      />

      {consoleMatch && (
        <MatchConsoleModal
          match={consoleMatch}
          teams={teams}
          config={config}
          disciplinaryMap={disciplinaryMap}
          onSave={(updated) => saveMatch(updated)}
          onClose={() => setConsoleMatchId(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          config={config}
          onSaveConfig={updateConfig}
          onExportJson={exportJson}
          onImportJson={importJson}
          onLoadSample={loadSampleData}
          onResetTournament={resetTournament}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showTelao && (
        <TelaoView
          config={config}
          teams={teams}
          matches={matches}
          standings={standings}
          scorers={scorers}
          onClose={() => setShowTelao(false)}
        />
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="no-print fixed right-4 bottom-18 z-50 flex max-w-sm flex-col gap-2 md:bottom-5"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
                toast.type === 'erro'
                  ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
                  : toast.type === 'info'
                    ? 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
              }`}
            >
              {toast.type === 'erro' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              ) : toast.type === 'info' ? (
                <Info className="h-4 w-4 shrink-0 text-slate-500" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="flex-1">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Fechar aviso"
                className="p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
