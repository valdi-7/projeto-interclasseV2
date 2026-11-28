import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CardEvent,
  GoalEvent,
  Match,
  MatchPhase,
  MatchStatus,
  PlayerDisciplinaryStatus,
  Team,
  TournamentConfig,
} from '../types/tournament';
import {
  createId,
  formatClock,
  getEffectiveSecondsRemaining,
  getGroupNames,
  PHASE_LABELS,
} from '../utils/tournamentMath';

interface MatchConsoleModalProps {
  match: Match;
  teams: Team[];
  config: TournamentConfig;
  disciplinaryMap: Record<string, PlayerDisciplinaryStatus>;
  onSave: (updated: Match) => void;
  onClose: () => void;
}

export function MatchConsoleModal({
  match,
  teams,
  config,
  disciplinaryMap,
  onSave,
  onClose,
}: MatchConsoleModalProps) {
  const [draft, setDraft] = useState<Match>(() => JSON.parse(JSON.stringify(match)));
  const [displaySeconds, setDisplaySeconds] = useState(() =>
    getEffectiveSecondsRemaining(match)
  );
  const [showMetaEdit, setShowMetaEdit] = useState(false);

  const teamA = teams.find((t) => t.id === draft.timeAId);
  const teamB = teams.find((t) => t.id === draft.timeBId);
  const groups = getGroupNames(config.quantidadeGrupos);

  useEffect(() => {
    const tick = () => {
      setDisplaySeconds(getEffectiveSecondsRemaining(draft));
    };
    tick();
    if (!draft.timer.rodando) return;
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [draft]);

  const toggleTimer = () => {
    setDraft((prev) => {
      if (prev.timer.rodando) {
        const remaining = getEffectiveSecondsRemaining(prev);
        return {
          ...prev,
          timer: {
            ...prev.timer,
            segundosRestantes: remaining,
            rodando: false,
            ultimaAtualizacao: undefined,
          },
        };
      }
      return {
        ...prev,
        status: prev.status === 'agendado' ? 'ao_vivo' : prev.status,
        placar: prev.placar ?? { a: 0, b: 0 },
        timer: {
          ...prev.timer,
          rodando: true,
          ultimaAtualizacao: Date.now(),
        },
      };
    });
  };

  const switchPeriod = () => {
    setDraft((prev) => ({
      ...prev,
      timer: {
        periodo: prev.timer.periodo === 1 ? 2 : 1,
        segundosRestantes: config.duracaoTempoMinutos * 60,
        rodando: false,
        ultimaAtualizacao: undefined,
      },
    }));
  };

  const resetTimer = () => {
    setDraft((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        segundosRestantes: config.duracaoTempoMinutos * 60,
        rodando: false,
        ultimaAtualizacao: undefined,
      },
    }));
  };

  const getElapsedMinute = (): number => {
    const totalSecPerHalf = config.duracaoTempoMinutos * 60;
    const elapsedInHalf = Math.max(0, totalSecPerHalf - displaySeconds);
    const baseMin = draft.timer.periodo === 2 ? config.duracaoTempoMinutos : 0;
    return baseMin + Math.max(1, Math.ceil(elapsedInHalf / 60));
  };

  const syncGoalSlots = (
    currentGols: GoalEvent[],
    sideTeamId: string,
    targetCount: number
  ): GoalEvent[] => {
    const otherGols = currentGols.filter((g) => g.timeId !== sideTeamId);
    const sideGols = currentGols.filter((g) => g.timeId === sideTeamId);

    if (sideGols.length === targetCount) return currentGols;
    if (sideGols.length > targetCount) {
      return [...otherGols, ...sideGols.slice(0, targetCount)];
    }
    const toAdd: GoalEvent[] = Array.from(
      { length: targetCount - sideGols.length },
      () => ({
        id: createId('gol'),
        timeId: sideTeamId,
        autorId: null,
        golContra: false,
        minuto: getElapsedMinute(),
      })
    );
    return [...otherGols, ...sideGols, ...toAdd];
  };

  const changeScore = (side: 'a' | 'b', delta: number) => {
    setDraft((prev) => {
      const current = prev.placar ?? { a: 0, b: 0 };
      const nextVal = Math.max(0, current[side] + delta);
      const nextPlacar = { ...current, [side]: nextVal };
      const teamId = side === 'a' ? prev.timeAId : prev.timeBId;
      const nextGols = syncGoalSlots(prev.gols, teamId, nextVal);
      return {
        ...prev,
        status: prev.status === 'agendado' ? 'ao_vivo' : prev.status,
        placar: nextPlacar,
        gols: nextGols,
      };
    });
  };

  const setDirectScore = (side: 'a' | 'b', raw: string) => {
    const val = Math.max(0, parseInt(raw, 10) || 0);
    setDraft((prev) => {
      const current = prev.placar ?? { a: 0, b: 0 };
      const nextPlacar = { ...current, [side]: val };
      const teamId = side === 'a' ? prev.timeAId : prev.timeBId;
      return {
        ...prev,
        status: prev.status === 'agendado' ? 'ao_vivo' : prev.status,
        placar: nextPlacar,
        gols: syncGoalSlots(prev.gols, teamId, val),
      };
    });
  };

  const addPlayerGoal = (side: 'a' | 'b', playerId: string) => {
    setDraft((prev) => {
      const current = prev.placar ?? { a: 0, b: 0 };
      const nextPlacar = { ...current, [side]: current[side] + 1 };
      const teamId = side === 'a' ? prev.timeAId : prev.timeBId;
      const newGoal: GoalEvent = {
        id: createId('gol'),
        timeId: teamId,
        autorId: playerId,
        golContra: false,
        minuto: getElapsedMinute(),
      };
      return {
        ...prev,
        status: prev.status === 'agendado' ? 'ao_vivo' : prev.status,
        placar: nextPlacar,
        gols: [...prev.gols, newGoal],
      };
    });
  };

  const updateGoalSlot = (goalId: string, value: string) => {
    setDraft((prev) => ({
      ...prev,
      gols: prev.gols.map((g) => {
        if (g.id !== goalId) return g;
        if (value === '__own__') {
          return { ...g, autorId: null, golContra: true };
        }
        if (value.startsWith('own:')) {
          return { ...g, autorId: value.slice(4), golContra: true };
        }
        return {
          ...g,
          autorId: value || null,
          golContra: false,
        };
      }),
    }));
  };

  const addCard = (teamId: string, jogadorId: string, tipo: 'amarelo' | 'vermelho') => {
    const card: CardEvent = {
      id: createId('card'),
      timeId: teamId,
      jogadorId,
      tipo,
      minuto: getElapsedMinute(),
    };
    setDraft((prev) => ({
      ...prev,
      cartoes: [...prev.cartoes, card],
    }));
  };

  const removeCard = (cardId: string) => {
    setDraft((prev) => ({
      ...prev,
      cartoes: prev.cartoes.filter((c) => c.id !== cardId),
    }));
  };

  const applyWO = (winnerId: string) => {
    const isA = winnerId === draft.timeAId;
    setDraft((prev) => ({
      ...prev,
      status: 'wo',
      woVencedorId: winnerId,
      placar: isA ? { a: config.placarWO, b: 0 } : { a: 0, b: config.placarWO },
      penaltis: null,
      gols: [],
      cartoes: [],
      timer: { ...prev.timer, rodando: false, ultimaAtualizacao: undefined },
    }));
  };

  const handleSaveAndFinish = (nextStatus?: MatchStatus) => {
    const finalRemaining = getEffectiveSecondsRemaining(draft);
    const resolvedStatus: MatchStatus =
      nextStatus ??
      (draft.status === 'agendado' && draft.placar !== null ? 'finalizado' : draft.status);

    const finalMatch: Match = {
      ...draft,
      status: resolvedStatus,
      placar:
        resolvedStatus === 'agendado'
          ? draft.placar
          : draft.placar ?? { a: 0, b: 0 },
      timer: {
        ...draft.timer,
        segundosRestantes: finalRemaining,
        rodando: resolvedStatus === 'finalizado' || resolvedStatus === 'wo' ? false : draft.timer.rodando,
        ultimaAtualizacao:
          resolvedStatus === 'finalizado' || resolvedStatus === 'wo'
            ? undefined
            : draft.timer.ultimaAtualizacao,
      },
    };
    onSave(finalMatch);
    onClose();
  };

  const golsA = draft.gols.filter((g) => g.timeId === draft.timeAId);
  const golsB = draft.gols.filter((g) => g.timeId === draft.timeBId);
  const isKnockoutDraw =
    draft.fase !== 'grupos' &&
    draft.placar !== null &&
    draft.placar.a === draft.placar.b &&
    draft.status !== 'wo';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Súmula e placar da partida"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-display truncate text-xl font-bold text-slate-900 dark:text-slate-50">
              Súmula · {teamA?.nome ?? 'Time A'} x {teamB?.nome ?? 'Time B'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {PHASE_LABELS[draft.fase]}
              {draft.grupo ? ` · ${draft.grupo}` : ''} · {draft.horario || 'Horário livre'} ·{' '}
              {draft.quadra || 'Quadra'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMetaEdit((v) => !v)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {showMetaEdit ? 'Fechar edição' : 'Editar jogo'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Edição completa de metadados da partida */}
          {showMetaEdit && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Editar detalhes da partida
              </h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Time A
                  </label>
                  <select
                    value={draft.timeAId}
                    onChange={(e) => setDraft({ ...draft, timeAId: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Time B
                  </label>
                  <select
                    value={draft.timeBId}
                    onChange={(e) => setDraft({ ...draft, timeBId: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Fase
                  </label>
                  <select
                    value={draft.fase}
                    onChange={(e) =>
                      setDraft({ ...draft, fase: e.target.value as MatchPhase })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {(Object.keys(PHASE_LABELS) as MatchPhase[]).map((k) => (
                      <option key={k} value={k}>
                        {PHASE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Data
                  </label>
                  <input
                    type="date"
                    value={draft.data}
                    onChange={(e) => setDraft({ ...draft, data: e.target.value })}
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Horário
                  </label>
                  <input
                    type="time"
                    value={draft.horario}
                    onChange={(e) => setDraft({ ...draft, horario: e.target.value })}
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Quadra
                  </label>
                  <input
                    type="text"
                    value={draft.quadra}
                    onChange={(e) => setDraft({ ...draft, quadra: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                {draft.fase === 'grupos' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Grupo
                    </label>
                    <select
                      value={draft.grupo || groups[0]}
                      onChange={(e) => setDraft({ ...draft, grupo: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    >
                      {groups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Cronômetro + Painel de Placar */}
          <div className="rounded-xl bg-slate-900 p-4 text-white dark:bg-slate-950 sm:p-5">
            {/* Cronômetro */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-3xl font-bold tracking-tight text-amber-400 sm:text-4xl">
                  {formatClock(displaySeconds)}
                </span>
                <div className="text-xs text-slate-300">
                  <div className="font-semibold">{draft.timer.periodo}º Tempo</div>
                  <div className="text-slate-400">
                    {draft.timer.rodando ? 'Cronômetro rodando' : 'Pausado'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTimer}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    draft.timer.rodando
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : 'bg-emerald-600 text-white hover:bg-emerald-500'
                  }`}
                >
                  {draft.timer.rodando ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>Pausar</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Iniciar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={switchPeriod}
                  className="min-h-[42px] rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  Trocar para {draft.timer.periodo === 1 ? '2º Tempo' : '1º Tempo'}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Resetar cronômetro"
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Placar Gigante com controles +1 / -1 */}
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
              {/* Time A */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-xs"
                    style={{ backgroundColor: teamA?.cor ?? '#15803D' }}
                  />
                  <span className="font-display text-xl font-bold">{teamA?.nome}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeScore('a', -1)}
                    aria-label="Remover 1 gol Time A"
                    className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={draft.placar?.a ?? 0}
                    onChange={(e) => setDirectScore('a', e.target.value)}
                    aria-label={`Gols ${teamA?.nome}`}
                    className="font-mono-num h-14 w-20 rounded-lg border border-slate-700 bg-slate-800/80 text-center text-3xl font-bold text-amber-400 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => changeScore('a', 1)}
                    aria-label="Adicionar 1 gol Time A"
                    className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Centro VS / Status */}
              <div className="flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-extrabold text-slate-500">
                  X
                </span>
                {draft.status === 'wo' && (
                  <span className="mt-1 text-xs font-bold text-amber-400">
                    Resultado definido por W.O.
                  </span>
                )}
              </div>

              {/* Time B */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-xs"
                    style={{ backgroundColor: teamB?.cor ?? '#1D4ED8' }}
                  />
                  <span className="font-display text-xl font-bold">{teamB?.nome}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeScore('b', -1)}
                    aria-label="Remover 1 gol Time B"
                    className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={draft.placar?.b ?? 0}
                    onChange={(e) => setDirectScore('b', e.target.value)}
                    aria-label={`Gols ${teamB?.nome}`}
                    className="font-mono-num h-14 w-20 rounded-lg border border-slate-700 bg-slate-800/80 text-center text-3xl font-bold text-amber-400 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => changeScore('b', 1)}
                    aria-label="Adicionar 1 gol Time B"
                    className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Disputa de Pênaltis (apenas mata-mata empatado) */}
            {isKnockoutDraw && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 border-t border-slate-800 pt-4">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Empate no mata-mata · Pênaltis:
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold">{teamA?.sigla}</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.penaltis?.a ?? 0}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        penaltis: {
                          a: Math.max(0, parseInt(e.target.value, 10) || 0),
                          b: draft.penaltis?.b ?? 0,
                        },
                      })
                    }
                    className="font-mono-num h-10 w-14 rounded-lg border border-amber-500/50 bg-slate-800 text-center text-lg font-bold text-amber-400"
                  />
                  <span className="text-slate-500">x</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.penaltis?.b ?? 0}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        penaltis: {
                          a: draft.penaltis?.a ?? 0,
                          b: Math.max(0, parseInt(e.target.value, 10) || 0),
                        },
                      })
                    }
                    className="font-mono-num h-10 w-14 rounded-lg border border-amber-500/50 bg-slate-800 text-center text-lg font-bold text-amber-400"
                  />
                  <span className="text-xs font-semibold">{teamB?.sigla}</span>
                </div>
              </div>
            )}
          </div>

          {/* Autores dos Gols (Artilharia) */}
          {(golsA.length > 0 || golsB.length > 0) && draft.status !== 'wo' && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                Autores dos Gols (Artilharia)
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { team: teamA, otherTeam: teamB, gols: golsA },
                  { team: teamB, otherTeam: teamA, gols: golsB },
                ].map((side, idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      Gols de {side.team?.nome} ({side.gols.length})
                    </div>
                    {side.gols.length === 0 ? (
                      <p className="text-xs text-slate-400">Nenhum gol marcado.</p>
                    ) : (
                      side.gols.map((goal, gIdx) => {
                        const selectVal = goal.golContra
                          ? goal.autorId
                            ? `own:${goal.autorId}`
                            : '__own__'
                          : goal.autorId ?? '';
                        return (
                          <div key={goal.id} className="flex items-center gap-2">
                            <span className="font-mono-num w-12 shrink-0 text-xs text-slate-500">
                              Gol #{gIdx + 1}
                            </span>
                            <select
                              value={selectVal}
                              onChange={(e) => updateGoalSlot(goal.id, e.target.value)}
                              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            >
                              <option value="">Selecionar jogador...</option>
                              {side.team?.jogadores.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.nome}
                                </option>
                              ))}
                              <option value="__own__">
                                Gol contra (adversário)
                              </option>
                              {side.otherTeam?.jogadores.map((p) => (
                                <option key={`own_${p.id}`} value={`own:${p.id}`}>
                                  Gol contra — {p.nome} ({side.otherTeam?.sigla})
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Atletas em quadra: +1 Gol rápido & Cartões (Disciplina) */}
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { team: teamA, side: 'a' as const },
              { team: teamB, side: 'b' as const },
            ].map(({ team, side }) => (
              <div
                key={side}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Elenco · {team?.nome}
                  </h3>
                  <span className="text-[11px] text-slate-500">Gol / Cartões</span>
                </div>
                <div className="space-y-2">
                  {team?.jogadores.map((p) => {
                    const disc = disciplinaryMap[p.id];
                    const matchYellows = draft.cartoes.filter(
                      (c) => c.jogadorId === p.id && c.tipo === 'amarelo'
                    ).length;
                    const matchReds = draft.cartoes.filter(
                      (c) => c.jogadorId === p.id && c.tipo === 'vermelho'
                    ).length;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-2.5 py-2 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {p.nome}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            {p.posicao === 'Goleiro' && <span>Goleiro</span>}
                            {disc?.suspenso && (
                              <span className="inline-flex items-center gap-0.5 font-bold text-red-600 dark:text-red-400">
                                <AlertTriangle className="h-3 w-3" />
                                Suspenso
                              </span>
                            )}
                            {matchYellows > 0 && (
                              <span className="font-mono-num font-bold text-amber-600 dark:text-amber-400">
                                {matchYellows} CA
                              </span>
                            )}
                            {matchReds > 0 && (
                              <span className="font-mono-num font-bold text-red-600 dark:text-red-400">
                                {matchReds} CV
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => addPlayerGoal(side, p.id)}
                            className="min-h-[36px] rounded-md border border-emerald-600/30 bg-emerald-50 px-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300"
                          >
                            +Gol
                          </button>
                          <button
                            type="button"
                            onClick={() => team && addCard(team.id, p.id, 'amarelo')}
                            title="Aplicar Cartão Amarelo"
                            className="flex min-h-[36px] min-w-[34px] items-center justify-center rounded-md border border-amber-400/60 bg-amber-100 text-xs font-bold text-amber-900 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
                          >
                            CA
                          </button>
                          <button
                            type="button"
                            onClick={() => team && addCard(team.id, p.id, 'vermelho')}
                            title="Aplicar Cartão Vermelho"
                            className="flex min-h-[36px] min-w-[34px] items-center justify-center rounded-md border border-red-400/60 bg-red-100 text-xs font-bold text-red-900 hover:bg-red-200 dark:bg-red-500/20 dark:text-red-300"
                          >
                            CV
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Cartões lançados nesta partida */}
          {draft.cartoes.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                Cartões registrados nesta partida
              </h3>
              <div className="space-y-1.5">
                {draft.cartoes.map((card) => {
                  const t = teams.find((x) => x.id === card.timeId);
                  const pl = t?.jogadores.find((x) => x.id === card.jogadorId);
                  return (
                    <div
                      key={card.id}
                      className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300"
                    >
                      <span>
                        <strong
                          className={
                            card.tipo === 'amarelo'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }
                        >
                          {card.tipo === 'amarelo' ? 'Cartão Amarelo' : 'Cartão Vermelho'}
                        </strong>{' '}
                        · {pl?.nome ?? 'Atleta'} ({t?.sigla}){' '}
                        {card.minuto ? `· ${card.minuto}'` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCard(card.id)}
                        aria-label="Remover cartão"
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Botão W.O. */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <span>W.O. automático ({config.placarWO} x 0):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => teamA && applyWO(teamA.id)}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                Vitória W.O. {teamA?.sigla}
              </button>
              <button
                type="button"
                onClick={() => teamB && applyWO(teamB.id)}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                Vitória W.O. {teamB?.sigla}
              </button>
            </div>
          </div>
        </div>

        {/* Footer Sticky Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-6">
          <button
            type="button"
            onClick={() => handleSaveAndFinish(draft.status === 'agendado' ? 'ao_vivo' : draft.status)}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            Salvar parcial (Ao vivo)
          </button>
          <button
            type="button"
            onClick={() =>
              handleSaveAndFinish(draft.status === 'wo' ? 'wo' : 'finalizado')
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Check className="h-4 w-4" />
            <span>Encerrar e salvar partida</span>
          </button>
        </div>
      </div>
    </div>
  );
}
