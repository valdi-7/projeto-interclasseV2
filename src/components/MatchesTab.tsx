import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  ClipboardEdit,
  Filter,
  Trash2,
} from 'lucide-react';
import type {
  Match,
  MatchPhase,
  PlayerDisciplinaryStatus,
  Team,
  TournamentConfig,
} from '../types/tournament';
import {
  getGroupNames,
  PHASE_LABELS,
  sortMatchesChronologically,
} from '../utils/tournamentMath';

interface MatchesTabProps {
  matches: Match[];
  teams: Team[];
  config: TournamentConfig;
  disciplinaryMap: Record<string, PlayerDisciplinaryStatus>;
  onOpenConsole: (match: Match) => void;
  onDeleteMatch: (matchId: string) => void;
  onGoToSchedule: () => void;
}

type StatusFilter = 'todos' | 'pendentes' | 'ao_vivo' | 'finalizados';

export function MatchesTab({
  matches,
  teams,
  config,
  disciplinaryMap,
  onOpenConsole,
  onDeleteMatch,
  onGoToSchedule,
}: MatchesTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [teamFilter, setTeamFilter] = useState<string>('todos');
  const [phaseFilter, setPhaseFilter] = useState<'todas' | 'grupos' | 'matamata'>('todas');
  const [groupFilter, setGroupFilter] = useState<string>('todos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const teamMap = useMemo(
    () => Object.fromEntries(teams.map((t) => [t.id, t])),
    [teams]
  );
  const groups = getGroupNames(config.quantidadeGrupos);

  const filteredMatches = useMemo(() => {
    return sortMatchesChronologically(matches).filter((m) => {
      if (m.isBye) return false;
      if (statusFilter === 'pendentes' && m.status !== 'agendado' && m.status !== 'ao_vivo') {
        return false;
      }
      if (statusFilter === 'ao_vivo' && m.status !== 'ao_vivo') return false;
      if (statusFilter === 'finalizados' && m.status !== 'finalizado' && m.status !== 'wo') {
        return false;
      }
      if (teamFilter !== 'todos' && m.timeAId !== teamFilter && m.timeBId !== teamFilter) {
        return false;
      }
      if (phaseFilter === 'grupos' && m.fase !== 'grupos') return false;
      if (phaseFilter === 'matamata' && m.fase === 'grupos') return false;
      if (groupFilter !== 'todos' && m.grupo !== groupFilter) return false;
      return true;
    });
  }, [matches, statusFilter, teamFilter, phaseFilter, groupFilter]);

  const statusLabel = (m: Match) => {
    if (m.status === 'ao_vivo') return 'Ao vivo';
    if (m.status === 'finalizado') return 'Encerrado';
    if (m.status === 'wo') return 'Encerrado (W.O.)';
    return 'Agendado';
  };

  return (
    <div className="space-y-5">
      {/* Barra de Filtros */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'pendentes', label: 'Pendentes' },
                { id: 'ao_vivo', label: 'Ao vivo' },
                { id: 'finalizados', label: 'Finalizados' },
              ] as { id: StatusFilter; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setStatusFilter(btn.id)}
                className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === btn.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="hidden h-4 w-4 text-slate-400 sm:block" />
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              aria-label="Filtrar por time"
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="todos">Todos os times</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>

            <select
              value={phaseFilter}
              onChange={(e) =>
                setPhaseFilter(e.target.value as 'todas' | 'grupos' | 'matamata')
              }
              aria-label="Filtrar por fase"
              className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="todas">Todas as fases</option>
              <option value="grupos">Fase de Grupos</option>
              <option value="matamata">Mata-mata</option>
            </select>

            {config.quantidadeGrupos > 1 && phaseFilter !== 'matamata' && (
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                aria-label="Filtrar por grupo"
                className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="todos">Todos os grupos</option>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </section>

      {/* Lista de Jogos */}
      {filteredMatches.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <CalendarPlus className="mb-3 h-10 w-10 text-slate-400" />
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Nenhuma partida encontrada
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {matches.length === 0
              ? 'Ainda não há jogos cadastrados. Marque uma partida manualmente ou use o gerador automático.'
              : 'Ajuste os filtros acima para visualizar outras partidas da agenda.'}
          </p>
          {matches.length === 0 && (
            <button
              type="button"
              onClick={onGoToSchedule}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
            >
              Marcar primeira partida
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMatches.map((m) => {
            const teamA = m.timeAId ? teamMap[m.timeAId] : undefined;
            const teamB = m.timeBId ? teamMap[m.timeBId] : undefined;
            const isPlayable = Boolean(m.timeAId && m.timeBId);
            const isPending = m.status === 'agendado' || m.status === 'ao_vivo';

            const suspendedInMatch = isPending
              ? [...m.escalacaoA, ...m.escalacaoB]
                  .map((pid) => disciplinaryMap[pid])
                  .filter((st): st is PlayerDisciplinaryStatus => Boolean(st?.suspenso))
              : [];

            const playerNameById = (id: string) =>
              teamA?.jogadores.find((p) => p.id === id)?.nome ??
              teamB?.jogadores.find((p) => p.id === id)?.nome ??
              'Atleta';

            return (
              <article
                key={m.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  {/* Quiet unboxed metadata line */}
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {PHASE_LABELS[m.fase as MatchPhase]}
                      {m.grupo ? ` · ${m.grupo}` : ''}
                      {m.data ? ` · ${m.data.split('-').reverse().join('/')}` : ''}
                      {m.horario ? ` · ${m.horario}` : ''}
                      {m.quadra ? ` · ${m.quadra}` : ''}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        m.status === 'ao_vivo'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : m.status === 'finalizado' || m.status === 'wo'
                            ? 'text-slate-700 dark:text-slate-300'
                            : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {m.status === 'ao_vivo' && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      )}
                      {statusLabel(m)}
                    </span>
                  </div>

                  {/* Painel Placar */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white dark:bg-slate-950">
                    <div className="flex items-center justify-end gap-2 min-w-0">
                      <span className={`truncate text-right text-sm font-bold sm:text-base ${!teamA ? 'italic text-slate-400' : ''}`}>
                        {teamA?.nome ?? 'A definir'}
                      </span>
                      <span
                        className="h-3 w-3 shrink-0 rounded-xs"
                        style={{ backgroundColor: teamA?.cor ?? '#64748B' }}
                      />
                    </div>

                    <div className="font-mono-num flex flex-col items-center px-2 text-center">
                      {m.placar ? (
                        <div className="text-2xl font-extrabold tracking-tight text-amber-400">
                          {m.placar.a} <span className="text-slate-500">x</span> {m.placar.b}
                        </div>
                      ) : (
                        <div className="text-base font-bold text-slate-400">vs</div>
                      )}
                      {m.penaltis && m.placar && m.placar.a === m.placar.b && (
                        <div className="text-[11px] font-semibold text-amber-300">
                          Pênaltis: ({m.penaltis.a}) x ({m.penaltis.b})
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 shrink-0 rounded-xs"
                        style={{ backgroundColor: teamB?.cor ?? '#64748B' }}
                      />
                      <span className={`truncate text-sm font-bold sm:text-base ${!teamB ? 'italic text-slate-400' : ''}`}>
                        {teamB?.nome ?? 'A definir'}
                      </span>
                    </div>
                  </div>

                  {/* Alerta de Suspensão na escalação */}
                  {suspendedInMatch.length > 0 && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400" />
                      <span>
                        <strong>Atleta(s) suspenso(s):</strong>{' '}
                        {suspendedInMatch
                          .map((s) => `${playerNameById(s.playerId)} (${s.motivo})`)
                          .join(', ')}
                      </span>
                    </div>
                  )}

                  {/* Resumo de gols e cartões */}
                  {(m.gols.length > 0 || m.cartoes.length > 0) && (
                    <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {m.gols.length > 0 && (
                        <p className="truncate">
                          <strong>Gols:</strong>{' '}
                          {m.gols
                            .map((g) =>
                              g.golContra
                                ? `${g.autorId ? playerNameById(g.autorId) : 'Adversário'} (GC)`
                                : g.autorId
                                  ? playerNameById(g.autorId)
                                  : 'A definir'
                            )
                            .join(', ')}
                        </p>
                      )}
                      {m.cartoes.length > 0 && (
                        <p className="truncate">
                          <strong>Cartões:</strong>{' '}
                          {m.cartoes
                            .map(
                              (c) =>
                                `${playerNameById(c.jogadorId)} (${c.tipo === 'amarelo' ? 'CA' : 'CV'})`
                            )
                            .join(', ')}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={!isPlayable}
                    onClick={() => isPlayable && onOpenConsole(m)}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    <ClipboardEdit className="h-4 w-4" />
                    <span>
                      {!isPlayable
                        ? 'Aguardando classificados'
                        : m.status === 'agendado'
                          ? 'Abrir Súmula / Ao Vivo'
                          : 'Editar Súmula / Placar'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === m.id) {
                        onDeleteMatch(m.id);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(m.id);
                        setTimeout(() => setConfirmDeleteId(null), 3500);
                      }
                    }}
                    aria-label="Excluir partida"
                    className={`inline-flex min-h-[40px] items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      confirmDeleteId === m.id
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {confirmDeleteId === m.id ? (
                      'Confirmar'
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
