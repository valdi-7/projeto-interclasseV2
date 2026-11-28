import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarPlus, Sparkles, Users } from 'lucide-react';
import type {
  Match,
  MatchPhase,
  PlayerDisciplinaryStatus,
  Team,
  TournamentConfig,
} from '../types/tournament';
import {
  createId,
  generateRoundRobinMatches,
  getGroupNames,
  PHASE_LABELS,
} from '../utils/tournamentMath';

interface ScheduleTabProps {
  teams: Team[];
  matches: Match[];
  config: TournamentConfig;
  disciplinaryMap: Record<string, PlayerDisciplinaryStatus>;
  onSaveMatch: (match: Match) => void;
  onAddMatchesBulk: (matches: Match[]) => void;
  onGoToTeams: () => void;
  onGoToMatches: () => void;
  onGoToKnockout: () => void;
}

export function ScheduleTab({
  teams,
  matches,
  config,
  disciplinaryMap,
  onSaveMatch,
  onAddMatchesBulk,
  onGoToTeams,
  onGoToMatches,
  onGoToKnockout,
}: ScheduleTabProps) {
  const groups = getGroupNames(config.quantidadeGrupos);
  const today = new Date().toISOString().slice(0, 10);

  const [timeAId, setTimeAId] = useState(teams[0]?.id ?? '');
  const [timeBId, setTimeBId] = useState(teams[1]?.id ?? '');
  const [fase, setFase] = useState<MatchPhase>(
    config.formato === 'matamata' ? 'quartas' : 'grupos'
  );
  const [grupo, setGrupo] = useState(groups[0]);
  const [data, setData] = useState(today);
  const [horario, setHorario] = useState('09:00');
  const [quadra, setQuadra] = useState('Quadra Principal');
  const [customLineupA, setCustomLineupA] = useState<string[] | null>(null);
  const [customLineupB, setCustomLineupB] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  // Auto Round-Robin Generator state
  const [rrData, setRrData] = useState(today);
  const [rrHora, setRrHora] = useState('08:30');
  const [rrIntervalo, setRrIntervalo] = useState(25);
  const [rrQuadras, setRrQuadras] = useState('Quadra Principal, Quadra Coberta');

  const teamA = useMemo(
    () => teams.find((t) => t.id === timeAId) ?? teams[0],
    [teams, timeAId]
  );
  const teamB = useMemo(
    () => teams.find((t) => t.id === timeBId) ?? teams[1],
    [teams, timeBId]
  );

  const activeLineupA = useMemo(() => {
    if (customLineupA) return customLineupA;
    return teamA ? teamA.jogadores.filter((j) => j.titular).map((j) => j.id) : [];
  }, [customLineupA, teamA]);

  const activeLineupB = useMemo(() => {
    if (customLineupB) return customLineupB;
    return teamB ? teamB.jogadores.filter((j) => j.titular).map((j) => j.id) : [];
  }, [customLineupB, teamB]);

  const togglePlayerInLineup = (side: 'A' | 'B', playerId: string) => {
    const base = side === 'A' ? activeLineupA : activeLineupB;
    const next = base.includes(playerId)
      ? base.filter((id) => id !== playerId)
      : [...base, playerId];
    if (side === 'A') setCustomLineupA(next);
    else setCustomLineupB(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamA || !teamB) {
      setError('Cadastre pelo menos 2 times antes de marcar uma partida.');
      return;
    }
    if (teamA.id === teamB.id) {
      setError('Selecione dois times diferentes para o confronto.');
      return;
    }

    const resolvedGroup =
      fase === 'grupos'
        ? teamA.grupo === teamB.grupo
          ? teamA.grupo
          : grupo
        : undefined;

    onSaveMatch({
      id: createId('match'),
      timeAId: teamA.id,
      timeBId: teamB.id,
      escalacaoA: activeLineupA,
      escalacaoB: activeLineupB,
      fase,
      grupo: resolvedGroup,
      data,
      horario,
      quadra: quadra.trim() || 'Quadra Principal',
      status: 'agendado',
      placar: null,
      penaltis: null,
      gols: [],
      cartoes: [],
      timer: {
        periodo: 1,
        segundosRestantes: config.duracaoTempoMinutos * 60,
        rodando: false,
      },
    });
    setError('');
    setCustomLineupA(null);
    setCustomLineupB(null);
  };

  const handleGenerateAll = () => {
    const quadraList = rrQuadras
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const created = generateRoundRobinMatches({
      teams,
      existingMatches: matches,
      config,
      data: rrData,
      horarioInicio: rrHora,
      intervaloMinutos: Math.max(5, rrIntervalo),
      quadras: quadraList.length > 0 ? quadraList : ['Quadra Principal'],
    });
    onAddMatchesBulk(created);
    if (created.length > 0) {
      onGoToMatches();
    }
  };

  if (teams.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
        <Users className="mb-3 h-10 w-10 text-slate-400" />
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
          Cadastre pelo menos 2 times
        </h2>
        <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Os times ficam salvos na aba Times para você apenas selecionar os confrontos aqui sem redigitar os jogadores.
        </p>
        <button
          type="button"
          onClick={onGoToTeams}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
        >
          Ir para Cadastro de Times
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Formulário Marcar Jogo */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
        <h2 className="font-display mb-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Marcar Nova Partida
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Time A (Mandante)
              </label>
              <select
                value={teamA?.id ?? ''}
                onChange={(e) => {
                  setTimeAId(e.target.value);
                  setCustomLineupA(null);
                  setError('');
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.grupo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Time B (Visitante)
              </label>
              <select
                value={teamB?.id ?? ''}
                onChange={(e) => {
                  setTimeBId(e.target.value);
                  setCustomLineupB(null);
                  setError('');
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.grupo})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Fase
              </label>
              <select
                value={fase}
                onChange={(e) => setFase(e.target.value as MatchPhase)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {(Object.keys(PHASE_LABELS) as MatchPhase[]).map((k) => (
                  <option key={k} value={k}>
                    {PHASE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            {fase === 'grupos' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Grupo
                </label>
                <select
                  value={teamA && teamB && teamA.grupo === teamB.grupo ? teamA.grupo : grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {groups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Data
              </label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Horário
              </label>
              <input
                type="time"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className={fase === 'grupos' ? 'sm:col-span-4' : 'sm:col-span-1'}>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Quadra / Local
              </label>
              <input
                type="text"
                value={quadra}
                onChange={(e) => setQuadra(e.target.value)}
                placeholder="Ex.: Quadra Principal"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Escalação e Alertas de Suspensão */}
          {teamA && teamB && (
            <div className="grid gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2">
              {[
                { label: teamA.nome, team: teamA, lineup: activeLineupA, side: 'A' as const },
                { label: teamB.nome, team: teamB, lineup: activeLineupB, side: 'B' as const },
              ].map((block) => (
                <div key={block.side}>
                  <h3 className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    Escalação · {block.label} ({block.lineup.length})
                  </h3>
                  <div className="space-y-1.5">
                    {block.team.jogadores.map((p) => {
                      const disc = disciplinaryMap[p.id];
                      const isSuspended = Boolean(disc?.suspenso);
                      const checked = block.lineup.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                            isSuspended
                              ? 'border-red-300 bg-red-50/80 text-red-900 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200'
                              : checked
                                ? 'border-emerald-600/30 bg-emerald-50/50 text-slate-900 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-slate-100'
                                : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePlayerInLineup(block.side, p.id)}
                              className="h-4 w-4 accent-emerald-700"
                            />
                            <span className="truncate font-medium">
                              {p.nome}
                              {p.posicao === 'Goleiro' ? ' (GOL)' : ''}
                            </span>
                          </span>
                          {isSuspended && (
                            <span className="inline-flex shrink-0 items-center gap-1 font-bold text-red-600 dark:text-red-400">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Suspenso
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Marcar partida na agenda</span>
          </button>
        </form>
      </section>

      {/* Gerador Automático */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {config.formato === 'matamata'
              ? 'Chaveamento Automático'
              : 'Gerador Automático'}
          </h2>
        </div>

        {config.formato === 'matamata' ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Seu torneio está no modo <strong>100% Mata-mata</strong>. Você pode sortear todas as chaves (Oitavas, Quartas, Semifinal e Final) automaticamente com folgas (BYE) e avanço automático dos vencedores na aba Mata-mata.
            </p>
            <button
              type="button"
              onClick={onGoToKnockout}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ir para Chaveamento Mata-mata</span>
            </button>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Gera todos os confrontos de turno único (todos contra todos) dentro de cada grupo, distribuindo horários e quadras automaticamente sem duplicar jogos já marcados.
            </p>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Data dos jogos
                  </label>
                  <input
                    type="date"
                    value={rrData}
                    onChange={(e) => setRrData(e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    1º horário
                  </label>
                  <input
                    type="time"
                    value={rrHora}
                    onChange={(e) => setRrHora(e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Intervalo entre partidas (minutos)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={rrIntervalo}
                  onChange={(e) => setRrIntervalo(Number(e.target.value) || 25)}
                  className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Quadras disponíveis (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={rrQuadras}
                  onChange={(e) => setRrQuadras(e.target.value)}
                  placeholder="Quadra Principal, Quadra Coberta"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAll}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
              >
                <Sparkles className="h-4 w-4" />
                <span>Gerar todos os jogos dos grupos</span>
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
