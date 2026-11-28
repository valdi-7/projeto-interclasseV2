import { useState } from 'react';
import { GitBranch, RefreshCw, Shuffle, Trophy } from 'lucide-react';
import type {
  Match,
  StandingRow,
  Team,
  TournamentConfig,
} from '../types/tournament';
import {
  generateKnockoutMatches,
  getMatchWinnerId,
  type KnockoutSeedMode,
  PHASE_LABELS,
} from '../utils/tournamentMath';

interface KnockoutTabProps {
  teams: Team[];
  matches: Match[];
  standings: Record<string, StandingRow[]>;
  config: TournamentConfig;
  onReplaceKnockout: (knockoutMatches: Match[]) => void;
  onOpenConsole: (match: Match) => void;
  onUpdateConfig: (nextConfig: TournamentConfig) => void;
  onGoToTeams: () => void;
}

export function KnockoutTab({
  teams,
  matches,
  standings,
  config,
  onReplaceKnockout,
  onOpenConsole,
  onUpdateConfig,
  onGoToTeams,
}: KnockoutTabProps) {
  const defaultSeed: KnockoutSeedMode =
    config.formato === 'matamata' ? 'aleatorio' : 'classificacao';

  const [seedMode, setSeedMode] = useState<KnockoutSeedMode>(defaultSeed);
  const [teamCountLimit, setTeamCountLimit] = useState<number>(() =>
    config.formato === 'matamata' ? Math.min(16, Math.max(2, teams.length)) : 4
  );
  const [incluirTerceiro, setIncluirTerceiro] = useState(true);
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [horario, setHorario] = useState('13:30');
  const [intervalo, setIntervalo] = useState(25);
  const [quadras, setQuadras] = useState('Quadra Principal');
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const koMatches = matches.filter((m) => m.fase !== 'grupos');
  const oitavas = koMatches
    .filter((m) => m.fase === 'oitavas')
    .sort((a, b) => (a.ordemChave ?? 0) - (b.ordemChave ?? 0));
  const quartas = koMatches
    .filter((m) => m.fase === 'quartas')
    .sort((a, b) => (a.ordemChave ?? 0) - (b.ordemChave ?? 0));
  const semis = koMatches
    .filter((m) => m.fase === 'semifinal')
    .sort((a, b) => (a.ordemChave ?? 0) - (b.ordemChave ?? 0));
  const terceiro = koMatches.find((m) => m.fase === 'terceiro');
  const finalMatch = koMatches.find((m) => m.fase === 'final');

  const championId = finalMatch ? getMatchWinnerId(finalMatch) : null;
  const championTeam = championId ? teamMap[championId] : null;

  const effectiveLimit =
    config.formato === 'matamata'
      ? Math.min(16, teams.length)
      : Math.min(16, Math.min(teams.length, teamCountLimit));

  const handleGenerate = () => {
    if (koMatches.length > 0 && !confirmRegenerate) {
      setConfirmRegenerate(true);
      setTimeout(() => setConfirmRegenerate(false), 4000);
      return;
    }

    const quadraList = quadras
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const created = generateKnockoutMatches({
      teams,
      standings,
      config,
      seedMode:
        config.formato === 'matamata' && seedMode === 'classificacao'
          ? 'aleatorio'
          : seedMode,
      teamCountLimit: effectiveLimit,
      incluirTerceiro,
      data,
      horarioInicio: horario,
      intervaloMinutos: Math.max(5, intervalo),
      quadras: quadraList.length > 0 ? quadraList : ['Quadra Principal'],
    });
    if (created.length > 0) {
      onReplaceKnockout(created);
      setConfirmRegenerate(false);
    }
  };

  const renderBracketCard = (m: Match) => {
    const tA = m.timeAId ? teamMap[m.timeAId] : undefined;
    const tB = m.timeBId ? teamMap[m.timeBId] : undefined;
    const winnerId = getMatchWinnerId(m);
    const isPlayable = !m.isBye && Boolean(m.timeAId && m.timeBId);

    if (m.isBye) {
      const byeTeam = tA ?? tB;
      return (
        <div
          key={m.id}
          className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/50"
        >
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>{PHASE_LABELS[m.fase]}</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Folga (BYE)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50/80 px-2.5 py-2 text-sm font-bold text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: byeTeam?.cor ?? '#15803D' }}
              />
              <span className="truncate">{byeTeam?.nome ?? 'Time'}</span>
            </span>
            <span className="shrink-0 text-[11px] font-semibold">
              Avança direto
            </span>
          </div>
        </div>
      );
    }

    return (
      <button
        key={m.id}
        type="button"
        disabled={!isPlayable}
        onClick={() => isPlayable && onOpenConsole(m)}
        className={`w-full rounded-xl border p-3 text-left transition-colors ${
          isPlayable
            ? 'border-slate-200 bg-white hover:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500'
            : 'cursor-default border-slate-200/80 bg-slate-50/70 opacity-85 dark:border-slate-800/80 dark:bg-slate-900/50'
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>
            {PHASE_LABELS[m.fase]}
            {m.horario ? ` · ${m.horario}` : ''}
          </span>
          <span
            className={
              m.status === 'ao_vivo'
                ? 'font-bold text-emerald-600 dark:text-emerald-400'
                : m.status === 'finalizado' || m.status === 'wo'
                  ? 'font-semibold text-slate-700 dark:text-slate-300'
                  : isPlayable
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-400'
            }
          >
            {m.status === 'ao_vivo'
              ? 'Ao vivo'
              : m.status === 'finalizado'
                ? 'Encerrado'
                : m.status === 'wo'
                  ? 'W.O.'
                  : isPlayable
                    ? 'Agendado'
                    : 'Aguardando'}
          </span>
        </div>

        <div className="space-y-1.5">
          {[
            { team: tA, score: m.placar?.a, pen: m.penaltis?.a, id: m.timeAId },
            { team: tB, score: m.placar?.b, pen: m.penaltis?.b, id: m.timeBId },
          ].map((row, idx) => {
            const isWinner = Boolean(winnerId && winnerId === row.id);
            return (
              <div
                key={idx}
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 ${
                  isWinner
                    ? 'bg-emerald-50 font-bold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'bg-slate-50 text-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: row.team?.cor ?? '#64748B' }}
                  />
                  <span
                    className={`truncate ${
                      !row.team ? 'italic text-slate-400 dark:text-slate-500' : ''
                    }`}
                  >
                    {row.team?.nome ?? 'A definir'}
                  </span>
                </span>
                <span className="font-mono-num shrink-0 text-sm font-bold">
                  {row.score !== undefined ? row.score : '—'}
                  {m.placar &&
                    m.placar.a === m.placar.b &&
                    row.pen !== undefined && (
                      <span className="ml-1 text-xs text-amber-600 dark:text-amber-400">
                        ({row.pen})
                      </span>
                    )}
                </span>
              </div>
            );
          })}
        </div>
      </button>
    );
  };

  const activeRoundColumns = [
    ...(oitavas.length > 0 ? [{ title: 'Oitavas de Final', items: oitavas }] : []),
    ...(quartas.length > 0 ? [{ title: 'Quartas de Final', items: quartas }] : []),
    ...(semis.length > 0 ? [{ title: 'Semifinais', items: semis }] : []),
  ];

  return (
    <div className="space-y-6">
      {/* Controles de Geração do Mata-mata */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {config.formato === 'matamata'
                ? 'Chaveamento · 100% Mata-mata'
                : 'Fase Final · Mata-mata'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Suporta de 2 a 16 times com avanço automático jogo a jogo, folga (BYE) para números ímpares e decisão nos pênaltis.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                onUpdateConfig({ ...config, formato: 'grupos_matamata' });
                setSeedMode('classificacao');
              }}
              className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors ${
                config.formato === 'grupos_matamata'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Grupos + Mata-mata
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateConfig({ ...config, formato: 'matamata' });
                setSeedMode('aleatorio');
              }}
              className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors ${
                config.formato === 'matamata'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              100% Mata-mata
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Critério das chaves
            </label>
            <select
              value={
                config.formato === 'matamata' && seedMode === 'classificacao'
                  ? 'aleatorio'
                  : seedMode
              }
              onChange={(e) => setSeedMode(e.target.value as KnockoutSeedMode)}
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {config.formato === 'grupos_matamata' && (
                <option value="classificacao">Classificação dos grupos</option>
              )}
              <option value="aleatorio">Sorteio aleatório</option>
              <option value="cadastro">Ordem de cadastro</option>
            </select>
          </div>

          {config.formato === 'grupos_matamata' && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Classificados
              </label>
              <select
                value={teamCountLimit}
                onChange={(e) => setTeamCountLimit(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={4}>Top 4 (Semifinais)</option>
                <option value={8} disabled={teams.length < 5}>
                  Top 8 (Quartas)
                </option>
                <option value={16} disabled={teams.length < 9}>
                  Top 16 (Oitavas)
                </option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Data
            </label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="font-mono-num min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              1º horário · Intervalo (min)
            </label>
            <div className="flex gap-1.5">
              <input
                type="time"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
                className="font-mono-num min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="number"
                min={5}
                max={120}
                value={intervalo}
                onChange={(e) => setIntervalo(Number(e.target.value) || 25)}
                className="font-mono-num min-h-[40px] w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Quadra(s)
            </label>
            <input
              type="text"
              value={quadras}
              onChange={(e) => setQuadras(e.target.value)}
              placeholder="Quadra Principal"
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-col justify-end gap-1.5">
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={incluirTerceiro}
                onChange={(e) => setIncluirTerceiro(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-700"
              />
              <span>Disputa de 3º lugar</span>
            </label>

            <button
              type="button"
              disabled={teams.length < 2}
              onClick={handleGenerate}
              className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-40 ${
                confirmRegenerate
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600'
              }`}
            >
              {seedMode === 'aleatorio' ? (
                <Shuffle className="h-3.5 w-3.5" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>
                {confirmRegenerate
                  ? 'Confirmar novo chaveamento'
                  : koMatches.length > 0
                    ? seedMode === 'aleatorio'
                      ? 'Sortear nova chave'
                      : 'Regerar chave'
                    : seedMode === 'aleatorio'
                      ? `Sortear chave (${effectiveLimit} times)`
                      : `Gerar chave (${effectiveLimit} times)`}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Banner de Campeão */}
      {championTeam && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 dark:border-amber-700/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-3">
            <Trophy className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Campeão do {config.nomeTorneio}
              </div>
              <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-slate-50">
                {championTeam.nome}
              </div>
            </div>
          </div>
          <span
            className="font-display flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold text-white"
            style={{ backgroundColor: championTeam.cor }}
          >
            {championTeam.sigla}
          </span>
        </div>
      )}

      {/* Chaveamento Visual (Bracket) */}
      {koMatches.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <GitBranch className="mb-3 h-10 w-10 text-slate-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Chaveamento ainda não gerado
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {teams.length < 2
              ? 'Cadastre pelo menos 2 times na aba Times para sortear ou montar o chaveamento.'
              : 'Clique em "Sortear chave" ou "Gerar chave" acima. Os vencedores avançam automaticamente para a fase seguinte assim que cada jogo termina.'}
          </p>
          {teams.length < 2 && (
            <button
              type="button"
              onClick={onGoToTeams}
              className="mt-4 inline-flex min-h-[42px] items-center rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Cadastrar times
            </button>
          )}
        </div>
      ) : (
        <div
          className={`grid gap-6 ${
            activeRoundColumns.length === 3
              ? 'lg:grid-cols-4'
              : activeRoundColumns.length === 2
                ? 'lg:grid-cols-3'
                : activeRoundColumns.length === 1
                  ? 'lg:grid-cols-2'
                  : 'lg:grid-cols-1 max-w-xl mx-auto'
          }`}
        >
          {activeRoundColumns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h3 className="font-display text-lg font-bold text-slate-700 dark:text-slate-300">
                {col.title}
              </h3>
              <div className="flex flex-col justify-around gap-3">
                {col.items.map(renderBracketCard)}
              </div>
            </div>
          ))}

          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-display text-lg font-bold text-amber-700 dark:text-amber-400">
                Grande Final
              </h3>
              {finalMatch ? (
                renderBracketCard(finalMatch)
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
                  Os vencedores das semifinais avançam automaticamente para a Final.
                </p>
              )}
            </div>

            {terceiro && (
              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-slate-600 dark:text-slate-400">
                  Disputa de 3º Lugar
                </h3>
                {renderBracketCard(terceiro)}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
