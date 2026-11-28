import { useState } from 'react';
import { AlertTriangle, Edit3, Plus, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import type { Player, Team, TournamentConfig } from '../types/tournament';
import {
  createId,
  findDuplicatePlayerAcrossTeams,
  getGroupNames,
  MODALITY_PRESETS,
  normalizeName,
  TEAM_COLORS,
} from '../utils/tournamentMath';

interface TeamsTabProps {
  teams: Team[];
  config: TournamentConfig;
  onSaveTeam: (team: Team) => void;
  onDeleteTeam: (teamId: string) => void;
  onLoadSample: () => void;
}

function buildInitialPlayers(config: TournamentConfig): Player[] {
  const count = Math.max(2, config.titularesPorTime);
  const temGoleiro = MODALITY_PRESETS[config.modalidade].temGoleiro;
  return Array.from({ length: count }, (_, idx) => ({
    id: createId('pl'),
    nome: '',
    numero: String(idx === 0 ? 1 : idx + 6),
    posicao: temGoleiro && idx === 0 ? 'Goleiro' : 'Linha',
    titular: true,
  }));
}

export function TeamsTab({
  teams,
  config,
  onSaveTeam,
  onDeleteTeam,
  onLoadSample,
}: TeamsTabProps) {
  const groups = getGroupNames(config.quantidadeGrupos);
  const temGoleiro = MODALITY_PRESETS[config.modalidade].temGoleiro;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');
  const [cor, setCor] = useState(TEAM_COLORS[0].hex);
  const [grupo, setGrupo] = useState(groups[0]);
  const [jogadores, setJogadores] = useState<Player[]>(() => buildInitialPlayers(config));
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setNome('');
    setSigla('');
    setCor(TEAM_COLORS[teams.length % TEAM_COLORS.length].hex);
    setGrupo(groups[0]);
    setJogadores(buildInitialPlayers(config));
    setFormError('');
  };

  const handleEdit = (team: Team) => {
    setEditingId(team.id);
    setNome(team.nome);
    setSigla(team.sigla);
    setCor(team.cor);
    setGrupo(groups.includes(team.grupo) ? team.grupo : groups[0]);
    setJogadores(team.jogadores.map((p) => ({ ...p })));
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddReserve = () => {
    setJogadores((prev) => [
      ...prev,
      {
        id: createId('pl'),
        nome: '',
        numero: String(prev.length + 10),
        posicao: 'Linha',
        titular: false,
      },
    ]);
  };

  const handleRemovePlayer = (idx: number) => {
    if (jogadores.length <= 2) return;
    setJogadores((prev) => prev.filter((_, i) => i !== idx));
  };

  const updatePlayer = (idx: number, patch: Partial<Player>) => {
    setJogadores((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, ...patch } : p))
    );
    setFormError('');
  };

  // Real-time anti-gato detection across other teams
  const crossTeamConflicts = jogadores
    .map((p) => {
      if (!p.nome.trim()) return null;
      const otherTeam = findDuplicatePlayerAcrossTeams(p.nome, teams, editingId ?? undefined);
      return otherTeam ? { playerName: p.nome.trim(), otherTeamName: otherTeam.nome } : null;
    })
    .filter((item): item is { playerName: string; otherTeamName: string } => item !== null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNome = nome.trim();
    const cleanSigla =
      sigla.trim().toUpperCase() ||
      cleanNome.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();

    if (!cleanNome) {
      setFormError('Informe o nome do time ou turma (ex.: 1º Ano A).');
      return;
    }

    const dupTeam = teams.find(
      (t) => t.id !== editingId && normalizeName(t.nome) === normalizeName(cleanNome)
    );
    if (dupTeam) {
      setFormError(`Já existe um time cadastrado com o nome "${dupTeam.nome}".`);
      return;
    }

    const filledPlayers = jogadores
      .map((p) => ({ ...p, nome: p.nome.trim() }))
      .filter((p) => p.nome.length > 0);

    if (filledPlayers.length < config.titularesPorTime) {
      setFormError(
        `Preencha pelo menos ${config.titularesPorTime} jogadores para a modalidade ${MODALITY_PRESETS[config.modalidade].label}.`
      );
      return;
    }

    const normList = filledPlayers.map((p) => normalizeName(p.nome));
    if (new Set(normList).size !== normList.length) {
      setFormError('Há jogadores repetidos dentro deste mesmo elenco.');
      return;
    }

    if (crossTeamConflicts.length > 0) {
      const first = crossTeamConflicts[0];
      setFormError(
        `Alerta anti-gato: "${first.playerName}" já está inscrito no time "${first.otherTeamName}".`
      );
      return;
    }

    onSaveTeam({
      id: editingId || createId('team'),
      nome: cleanNome,
      sigla: cleanSigla || 'TIM',
      cor,
      grupo: groups.includes(grupo) ? grupo : groups[0],
      jogadores: filledPlayers,
    });
    resetForm();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Cadastro / Edição de Time */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {editingId ? 'Editar Time' : 'Cadastrar Time'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nome da turma / time
              </label>
              <input
                type="text"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  setFormError('');
                }}
                placeholder="Ex.: 1º Ano A"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sigla
              </label>
              <input
                type="text"
                maxLength={4}
                value={sigla}
                onChange={(e) => setSigla(e.target.value.toUpperCase())}
                placeholder="1A"
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold uppercase text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {config.formato === 'grupos_matamata' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Grupo / Chave
                </label>
                <select
                  value={groups.includes(grupo) ? grupo : groups[0]}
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

            <div className={config.formato === 'matamata' ? 'col-span-2' : ''}>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cor do uniforme
              </label>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {TEAM_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    onClick={() => setCor(c.hex)}
                    className={`h-7 w-7 rounded-md transition-transform ${
                      cor === c.hex
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Elenco */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Elenco ({jogadores.length} atletas · mín. {config.titularesPorTime} titulares)
              </span>
              <button
                type="button"
                onClick={handleAddReserve}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Adicionar reserva</span>
              </button>
            </div>

            <div className="space-y-2">
              {jogadores.map((player, idx) => (
                <div key={player.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={2}
                    value={player.numero ?? ''}
                    onChange={(e) => updatePlayer(idx, { numero: e.target.value })}
                    placeholder="#"
                    aria-label={`Número do jogador ${idx + 1}`}
                    className="font-mono-num w-11 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-center text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  />

                  <input
                    type="text"
                    value={player.nome}
                    onChange={(e) => updatePlayer(idx, { nome: e.target.value })}
                    placeholder={
                      temGoleiro && idx === 0
                        ? 'Jogador 1 (Goleiro)'
                        : player.titular
                          ? `Titular ${idx + 1}`
                          : `Reserva ${idx + 1}`
                    }
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />

                  {temGoleiro && (
                    <button
                      type="button"
                      onClick={() =>
                        updatePlayer(idx, {
                          posicao: player.posicao === 'Goleiro' ? 'Linha' : 'Goleiro',
                        })
                      }
                      title="Marcar como Goleiro"
                      className={`min-h-[38px] shrink-0 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                        player.posicao === 'Goleiro'
                          ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-500/60 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'border-slate-200 text-slate-500 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {player.posicao === 'Goleiro' ? 'GOL' : 'LIN'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => updatePlayer(idx, { titular: !player.titular })}
                    title="Alternar Titular / Reserva"
                    className={`min-h-[38px] shrink-0 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                      player.titular
                        ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {player.titular ? 'TIT' : 'RES'}
                  </button>

                  {jogadores.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePlayer(idx)}
                      aria-label="Remover jogador"
                      className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {crossTeamConflicts.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <strong>Validação anti-gato:</strong>{' '}
                {crossTeamConflicts
                  .map((c) => `"${c.playerName}" já pertence ao time ${c.otherTeamName}`)
                  .join('; ')}
                .
              </div>
            </div>
          )}

          {formError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Salvar alterações do time' : 'Cadastrar time'}</span>
          </button>
        </form>
      </section>

      {/* Lista de Times Cadastrados */}
      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Times Cadastrados ({teams.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cadastre cada turma uma vez e selecione nos confrontos sem digitar tudo de novo.
            </p>
          </div>
          {teams.length === 0 && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
            >
              Carregar campeonato de exemplo
            </button>
          )}
        </div>

        {teams.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <Users className="mb-3 h-10 w-10 text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Nenhum time cadastrado ainda
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Preencha o formulário ao lado para cadastrar as turmas do interclasse ou carregue um campeonato de exemplo para testar todas as abas agora.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {teams.map((team) => {
              const titulares = team.jogadores.filter((j) => j.titular);
              const reservas = team.jogadores.filter((j) => !j.titular);
              return (
                <article
                  key={team.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base font-extrabold text-white"
                          style={{ backgroundColor: team.cor }}
                        >
                          {team.sigla}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
                            {team.nome}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {config.formato === 'grupos_matamata' ? `${team.grupo} · ` : ''}
                            {team.jogadores.length} atleta(s)
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(team)}
                          aria-label={`Editar ${team.nome}`}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirmDeleteId === team.id) {
                              onDeleteTeam(team.id);
                              setConfirmDeleteId(null);
                            } else {
                              setConfirmDeleteId(team.id);
                              setTimeout(() => setConfirmDeleteId(null), 3500);
                            }
                          }}
                          aria-label={`Excluir ${team.nome}`}
                          className={`flex min-h-[36px] items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors ${
                            confirmDeleteId === team.id
                              ? 'bg-red-600 text-white'
                              : 'text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400'
                          }`}
                        >
                          {confirmDeleteId === team.id ? (
                            'Confirmar'
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {titulares.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <span className="font-mono-num mr-1.5 text-slate-400">
                              #{p.numero || '—'}
                            </span>
                            {p.nome}
                          </span>
                          {p.posicao === 'Goleiro' && (
                            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                              <Shield className="h-3 w-3" />
                              Goleiro
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>

                    {reservas.length > 0 && (
                      <p className="mt-2.5 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        Reservas: {reservas.map((r) => r.nome).join(', ')}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
