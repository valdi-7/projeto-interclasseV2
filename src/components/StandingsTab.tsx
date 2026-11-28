import { Table2 } from 'lucide-react';
import type { StandingRow, TournamentConfig } from '../types/tournament';

interface StandingsTabProps {
  standings: Record<string, StandingRow[]>;
  config: TournamentConfig;
  onGoToTeams: () => void;
}

export function StandingsTab({
  standings,
  config,
  onGoToTeams,
}: StandingsTabProps) {
  const groupKeys = Object.keys(standings);
  const totalTeams = Object.values(standings).reduce((acc, r) => acc + r.length, 0);

  if (totalTeams === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
        <Table2 className="mb-3 h-10 w-10 text-slate-400" />
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
          Tabela de classificação vazia
        </h2>
        <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Cadastre os times e registre os resultados dos jogos da fase de grupos para ver a classificação atualizada.
        </p>
        <button
          type="button"
          onClick={onGoToTeams}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
        >
          Cadastrar times
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupKeys.map((groupName) => {
        const rows = standings[groupName] || [];
        return (
          <section
            key={groupName}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800 sm:px-5">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {groupKeys.length === 1 ? 'Classificação Geral' : groupName}
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Classificam-se os {config.classificadosPorGrupo} primeiros
              </span>
            </div>

            {rows.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500 dark:text-slate-400">
                Nenhum time alocado neste grupo.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                      <th className="py-2.5 pl-4 pr-2 text-center">#</th>
                      <th className="px-3 py-2.5">Time</th>
                      <th className="px-2.5 py-2.5 text-right font-bold">P</th>
                      <th className="px-2.5 py-2.5 text-right">J</th>
                      <th className="px-2.5 py-2.5 text-right">V</th>
                      <th className="px-2.5 py-2.5 text-right">E</th>
                      <th className="px-2.5 py-2.5 text-right">D</th>
                      <th className="px-2.5 py-2.5 text-right">GP</th>
                      <th className="px-2.5 py-2.5 text-right">GC</th>
                      <th className="px-2.5 py-2.5 text-right">SG</th>
                      <th className="px-2.5 py-2.5 text-right">%</th>
                      <th className="px-3 py-2.5 text-center">Últimos</th>
                      <th className="px-3 py-2.5 text-right">CA/CV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row, idx) => {
                      const pos = idx + 1;
                      const isQualified = pos <= config.classificadosPorGrupo;
                      const isEliminatedZone =
                        rows.length > config.classificadosPorGrupo &&
                        pos === rows.length &&
                        row.j > 0;

                      return (
                        <tr
                          key={row.team.id}
                          className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                            isQualified
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                              : isEliminatedZone
                                ? 'bg-red-50/40 dark:bg-red-950/15'
                                : ''
                          }`}
                        >
                          <td className="font-mono-num py-2.5 pl-4 pr-2 text-center font-bold">
                            <span
                              className={
                                isQualified
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : isEliminatedZone
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-slate-500 dark:text-slate-400'
                              }
                            >
                              {pos}
                            </span>
                          </td>

                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="h-3 w-3 shrink-0 rounded-xs"
                                style={{ backgroundColor: row.team.cor }}
                              />
                              <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {row.team.nome}
                              </span>
                            </div>
                          </td>

                          <td className="font-mono-num px-2.5 py-2.5 text-right font-extrabold text-slate-900 dark:text-slate-50">
                            {row.p}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.j}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.v}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.e}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.d}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.gp}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.gc}
                          </td>
                          <td
                            className={`font-mono-num px-2.5 py-2.5 text-right font-semibold ${
                              row.sg > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : row.sg < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-slate-500'
                            }`}
                          >
                            {row.sg > 0 ? `+${row.sg}` : row.sg}
                          </td>
                          <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                            {row.aproveitamento}%
                          </td>

                          <td className="px-3 py-2.5">
                            <div className="flex items-center justify-center gap-1">
                              {row.ultimos.length === 0 ? (
                                <span className="text-xs text-slate-400">—</span>
                              ) : (
                                row.ultimos.map((res, rIdx) => (
                                  <span
                                    key={rIdx}
                                    title={
                                      res === 'V'
                                        ? 'Vitória'
                                        : res === 'E'
                                          ? 'Empate'
                                          : 'Derrota'
                                    }
                                    className={`font-mono-num inline-flex h-5 w-5 items-center justify-center rounded-xs text-[10px] font-bold ${
                                      res === 'V'
                                        ? 'bg-emerald-600 text-white'
                                        : res === 'E'
                                          ? 'bg-slate-400 text-white dark:bg-slate-600'
                                          : 'bg-red-600 text-white'
                                    }`}
                                  >
                                    {res}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>

                          <td className="font-mono-num px-3 py-2.5 text-right text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {row.amarelos}/{row.vermelhos}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}

      {/* Legenda clara e acessível */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            <span>Zona de classificação (Top {config.classificadosPorGrupo})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-600" />
            <span>Lanterna / Eliminação</span>
          </span>
        </div>
        <span>
          Desempate: Pontos · Vitórias · Confronto Direto · Saldo · Gols Pró · Fair Play
        </span>
      </div>
    </div>
  );
}
