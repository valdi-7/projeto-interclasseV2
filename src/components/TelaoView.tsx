import { useEffect, useState } from 'react';
import { Pause, Play, X } from 'lucide-react';
import type {
  Match,
  ScorerRow,
  StandingRow,
  Team,
  TournamentConfig,
} from '../types/tournament';
import {
  formatClock,
  getEffectiveSecondsRemaining,
  PHASE_LABELS,
  sortMatchesChronologically,
} from '../utils/tournamentMath';

interface TelaoViewProps {
  config: TournamentConfig;
  teams: Team[];
  matches: Match[];
  standings: Record<string, StandingRow[]>;
  scorers: ScorerRow[];
  onClose: () => void;
}

type TelaoScreen = 'jogos' | 'tabela' | 'artilharia' | 'matamata';

export function TelaoView({
  config,
  teams,
  matches,
  standings,
  scorers,
  onClose,
}: TelaoViewProps) {
  const [screen, setScreen] = useState<TelaoScreen>('jogos');
  const [autoRotate, setAutoRotate] = useState(true);
  const [nowTick, setNowTick] = useState(Date.now());

  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const allowedScreens: TelaoScreen[] =
    config.formato === 'matamata'
      ? ['jogos', 'matamata', 'artilharia']
      : ['jogos', 'tabela', 'artilharia', 'matamata'];

  useEffect(() => {
    if (!allowedScreens.includes(screen)) {
      setScreen(allowedScreens[0]);
    }
  }, [config.formato, screen]);

  useEffect(() => {
    if (!autoRotate) return;
    const id = window.setInterval(() => {
      setScreen((prev) => {
        const idx = allowedScreens.indexOf(prev);
        return allowedScreens[(idx + 1) % allowedScreens.length];
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoRotate, config.formato]);

  const ordered = sortMatchesChronologically(matches).filter((m) => !m.isBye);
  const liveMatches = ordered.filter((m) => m.status === 'ao_vivo');
  const upcomingMatches = ordered
    .filter((m) => m.status === 'agendado' && m.timeAId && m.timeBId)
    .slice(0, 6);
  const recentFinished = ordered
    .filter((m) => m.status === 'finalizado' || m.status === 'wo')
    .slice(-4)
    .reverse();
  const koMatches = matches.filter((m) => m.fase !== 'grupos' && !m.isBye);
  const groupKeys = Object.keys(standings);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-50"
      data-tick={nowTick}
    >
      {/* Top Projection Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-4">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            {config.nomeTorneio}
          </h1>
          <span className="text-sm text-slate-400">Modo Telão</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
            {(
              [
                { id: 'jogos', label: 'Placar & Agenda' },
                { id: 'tabela', label: 'Classificação' },
                { id: 'artilharia', label: 'Artilharia' },
                { id: 'matamata', label: 'Mata-mata' },
              ] as { id: TelaoScreen; label: string }[]
            )
              .filter((item) => allowedScreens.includes(item.id))
              .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  screen === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {autoRotate ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Rotação 15s</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Pausado</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 text-xs font-semibold text-white hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
            <span>Sair (Esc)</span>
          </button>
        </div>
      </header>

      {/* Main Projection Content */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        {screen === 'jogos' && (
          <div className="mx-auto max-w-7xl space-y-8">
            {liveMatches.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-emerald-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Em andamento agora</span>
                </h2>
                <div className="grid gap-5 lg:grid-cols-2">
                  {liveMatches.map((m) => {
                    const tA = teamMap[m.timeAId];
                    const tB = teamMap[m.timeBId];
                    return (
                      <div
                        key={m.id}
                        className="rounded-2xl border border-emerald-500/40 bg-slate-900 p-6"
                      >
                        <div className="mb-4 flex items-center justify-between text-sm text-slate-400">
                          <span>
                            {PHASE_LABELS[m.fase]} {m.grupo ? `· ${m.grupo}` : ''} · {m.quadra}
                          </span>
                          <span className="font-mono-num text-xl font-bold text-amber-400">
                            {m.timer.periodo}ºT · {formatClock(getEffectiveSecondsRemaining(m))}
                          </span>
                        </div>
                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                          <div className="text-right">
                            <div className="font-display text-3xl font-extrabold text-white">
                              {tA?.nome}
                            </div>
                          </div>
                          <div className="font-mono-num px-4 text-5xl font-extrabold text-amber-400">
                            {m.placar?.a ?? 0} x {m.placar?.b ?? 0}
                          </div>
                          <div>
                            <div className="font-display text-3xl font-extrabold text-white">
                              {tB?.nome}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="grid gap-8 lg:grid-cols-2">
              <section className="space-y-3">
                <h2 className="font-display text-2xl font-bold text-white">
                  Próximos Jogos
                </h2>
                {upcomingMatches.length === 0 ? (
                  <p className="text-slate-400">Sem jogos pendentes na fila.</p>
                ) : (
                  <div className="space-y-2.5">
                    {upcomingMatches.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-3.5"
                      >
                        <div className="font-mono-num text-base font-bold text-amber-400">
                          {m.horario || '--:--'}
                        </div>
                        <div className="flex-1 text-center text-lg font-bold text-white">
                          {teamMap[m.timeAId]?.nome} <span className="text-slate-500">x</span>{' '}
                          {teamMap[m.timeBId]?.nome}
                        </div>
                        <div className="text-xs text-slate-400">{m.quadra}</div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <h2 className="font-display text-2xl font-bold text-white">
                  Últimos Resultados
                </h2>
                {recentFinished.length === 0 ? (
                  <p className="text-slate-400">Nenhum jogo encerrado ainda.</p>
                ) : (
                  <div className="space-y-2.5">
                    {recentFinished.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-3.5"
                      >
                        <span className="flex-1 text-right text-lg font-bold text-white">
                          {teamMap[m.timeAId]?.nome}
                        </span>
                        <span className="font-mono-num rounded-lg bg-slate-800 px-3 py-1 text-xl font-extrabold text-amber-400">
                          {m.placar?.a ?? 0} x {m.placar?.b ?? 0}
                        </span>
                        <span className="flex-1 text-left text-lg font-bold text-white">
                          {teamMap[m.timeBId]?.nome}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {screen === 'tabela' && (
          <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
            {groupKeys.map((g) => (
              <div
                key={g}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
              >
                <div className="border-b border-slate-800 px-6 py-4">
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {groupKeys.length === 1 ? 'Classificação Geral' : g}
                  </h2>
                </div>
                <table className="w-full text-left text-base tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs text-slate-400">
                      <th className="py-3 pl-5 pr-2 text-center">#</th>
                      <th className="px-3 py-3">Time</th>
                      <th className="px-3 py-3 text-right">P</th>
                      <th className="px-3 py-3 text-right">J</th>
                      <th className="px-3 py-3 text-right">V</th>
                      <th className="px-3 py-3 pr-5 text-right">SG</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(standings[g] || []).map((r, i) => (
                      <tr
                        key={r.team.id}
                        className={
                          i < config.classificadosPorGrupo ? 'bg-emerald-950/30' : ''
                        }
                      >
                        <td className="font-mono-num py-3 pl-5 pr-2 text-center font-bold text-emerald-400">
                          {i + 1}
                        </td>
                        <td className="px-3 py-3 font-bold text-white">
                          {r.team.nome}
                        </td>
                        <td className="font-mono-num px-3 py-3 text-right font-extrabold text-amber-400">
                          {r.p}
                        </td>
                        <td className="font-mono-num px-3 py-3 text-right text-slate-300">
                          {r.j}
                        </td>
                        <td className="font-mono-num px-3 py-3 text-right text-slate-300">
                          {r.v}
                        </td>
                        <td className="font-mono-num px-3 py-3 pr-5 text-right text-slate-300">
                          {r.sg > 0 ? `+${r.sg}` : r.sg}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {screen === 'artilharia' && (
          <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 px-6 py-4">
              <h2 className="font-display text-3xl font-extrabold text-white">
                Artilharia do Torneio
              </h2>
            </div>
            {scorers.length === 0 ? (
              <p className="p-8 text-center text-slate-400">
                Nenhum gol registrado ainda.
              </p>
            ) : (
              <table className="w-full text-left text-lg tabular-nums">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3 pl-6 pr-2 text-center">#</th>
                    <th className="px-4 py-3">Jogador</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="py-3 pl-4 pr-6 text-right">Gols</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {scorers.slice(0, 10).map((s, idx) => (
                    <tr key={s.player.id}>
                      <td className="font-mono-num py-3.5 pl-6 pr-2 text-center font-bold text-amber-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-white">
                        {s.player.nome}
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">{s.team.nome}</td>
                      <td className="font-mono-num py-3.5 pl-4 pr-6 text-right text-2xl font-extrabold text-emerald-400">
                        {s.gols}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {screen === 'matamata' && (
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display mb-6 text-3xl font-extrabold text-white">
              Chaveamento Mata-mata
            </h2>
            {koMatches.length === 0 ? (
              <p className="text-slate-400">Mata-mata ainda não iniciado.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {koMatches.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
                  >
                    <div className="mb-2 text-xs font-semibold text-amber-400">
                      {PHASE_LABELS[m.fase]} · {m.horario}
                    </div>
                    <div className="flex items-center justify-between text-xl font-bold text-white">
                      <span>{teamMap[m.timeAId]?.nome ?? 'A definir'}</span>
                      <span className="font-mono-num text-amber-400">
                        {m.placar?.a ?? '—'}
                        {m.placar && m.placar.a === m.placar.b && m.penaltis
                          ? ` (${m.penaltis.a})`
                          : ''}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xl font-bold text-white">
                      <span>{teamMap[m.timeBId]?.nome ?? 'A definir'}</span>
                      <span className="font-mono-num text-amber-400">
                        {m.placar?.b ?? '—'}
                        {m.placar && m.placar.a === m.placar.b && m.penaltis
                          ? ` (${m.penaltis.b})`
                          : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
