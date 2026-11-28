import { Award, Shield } from 'lucide-react';
import type { GoalkeeperRow, ScorerRow } from '../types/tournament';

interface StatsTabProps {
  scorers: ScorerRow[];
  goalkeepers: GoalkeeperRow[];
}

export function StatsTab({ scorers, goalkeepers }: StatsTabProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Artilharia */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Artilharia
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Exclui gols contra
          </span>
        </div>

        {scorers.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Nenhum gol atribuído a jogadores ainda. Ao salvar placares na aba Jogos, selecione os autores dos gols.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="py-2.5 pl-5 pr-2 text-center">#</th>
                  <th className="px-3 py-2.5">Jogador</th>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5 text-right">Jogos</th>
                  <th className="px-3 py-2.5 text-right">Média</th>
                  <th className="py-2.5 pl-3 pr-5 text-right font-bold">Gols</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scorers.map((row, idx) => (
                  <tr
                    key={row.player.id}
                    className={
                      idx === 0
                        ? 'bg-amber-50/50 dark:bg-amber-950/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="font-mono-num py-2.5 pl-5 pr-2 text-center font-bold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                      {row.player.nome}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: row.team.cor }}
                        />
                        {row.team.nome}
                      </span>
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {row.jogos}
                    </td>
                    <td className="font-mono-num px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {row.media.toFixed(2)}
                    </td>
                    <td className="font-mono-num py-2.5 pl-3 pr-5 text-right text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                      {row.gols}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Goleiro Menos Vazado */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Goleiro Menos Vazado
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Ordenado por média
          </span>
        </div>

        {goalkeepers.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            O ranking será preenchido automaticamente quando houver partidas finalizadas.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="py-2.5 pl-4 pr-2 text-center">#</th>
                  <th className="px-2.5 py-2.5">Goleiro</th>
                  <th className="px-2.5 py-2.5 text-right">J</th>
                  <th className="px-2.5 py-2.5 text-right">GS</th>
                  <th className="px-2.5 py-2.5 text-right">SG</th>
                  <th className="py-2.5 pl-2.5 pr-4 text-right font-bold">Média</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {goalkeepers.map((row, idx) => (
                  <tr
                    key={row.player.id}
                    className={
                      idx === 0
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="font-mono-num py-2.5 pl-4 pr-2 text-center font-bold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {row.player.nome}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {row.team.nome}
                      </div>
                    </td>
                    <td className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {row.jogos}
                    </td>
                    <td className="font-mono-num px-2.5 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {row.golsSofridos}
                    </td>
                    <td
                      title="Jogos sem sofrer gol (Clean Sheets)"
                      className="font-mono-num px-2.5 py-2.5 text-right text-slate-600 dark:text-slate-300"
                    >
                      {row.semSofrerGol}
                    </td>
                    <td className="font-mono-num py-2.5 pl-2.5 pr-4 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                      {row.media.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
