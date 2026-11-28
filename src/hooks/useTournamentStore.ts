import { useCallback, useEffect, useState } from 'react';
import type {
  Match,
  Team,
  ToastMessage,
  TournamentConfig,
  TournamentState,
} from '../types/tournament';
import {
  createId,
  createSampleTournament,
  DEFAULT_CONFIG,
  normalizeName,
  syncKnockoutProgression,
  TEAM_COLORS,
} from '../utils/tournamentMath';

const STORAGE_KEY = 'interclasse_v2_state';
const THEME_KEY = 'interclasse_theme';

interface LegacyMatch {
  id: number;
  timeA: { nome: string; jogadores: string[] };
  timeB: { nome: string; jogadores: string[] };
  placar: { a: number; b: number } | null;
}

function migrateLegacyMatches(): TournamentState | null {
  try {
    const raw = localStorage.getItem('partidas');
    if (!raw) return null;
    const legacy = JSON.parse(raw) as LegacyMatch[];
    if (!Array.isArray(legacy) || legacy.length === 0) return null;

    const teamsByNorm: Record<string, Team> = {};
    const matches: Match[] = [];
    let colorIdx = 0;

    const getOrCreateTeam = (nome: string, playerNames: string[]): Team => {
      const norm = normalizeName(nome);
      if (teamsByNorm[norm]) return teamsByNorm[norm];

      const cleanSigla = nome
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 3)
        .toUpperCase() || `T${colorIdx + 1}`;
      const team: Team = {
        id: createId('team'),
        nome: nome.trim(),
        sigla: cleanSigla,
        cor: TEAM_COLORS[colorIdx % TEAM_COLORS.length].hex,
        grupo: 'Grupo A',
        jogadores: playerNames.map((pName, idx) => ({
          id: createId('pl'),
          nome: pName.trim(),
          numero: String(idx === 0 ? 1 : idx + 6),
          posicao: idx === 0 ? 'Goleiro' : 'Linha',
          titular: idx < 5,
        })),
      };
      colorIdx += 1;
      teamsByNorm[norm] = team;
      return team;
    };

    const today = new Date().toISOString().slice(0, 10);

    for (const item of legacy) {
      const tA = getOrCreateTeam(item.timeA.nome, item.timeA.jogadores);
      const tB = getOrCreateTeam(item.timeB.nome, item.timeB.jogadores);

      matches.push({
        id: createId('m'),
        timeAId: tA.id,
        timeBId: tB.id,
        escalacaoA: tA.jogadores.filter((j) => j.titular).map((j) => j.id),
        escalacaoB: tB.jogadores.filter((j) => j.titular).map((j) => j.id),
        fase: 'grupos',
        grupo: 'Grupo A',
        data: today,
        horario: '09:00',
        quadra: 'Quadra Principal',
        status: item.placar ? 'finalizado' : 'agendado',
        placar: item.placar,
        penaltis: null,
        gols: [],
        cartoes: [],
        timer: {
          periodo: 1,
          segundosRestantes: DEFAULT_CONFIG.duracaoTempoMinutos * 60,
          rodando: false,
        },
      });
    }

    return {
      config: { ...DEFAULT_CONFIG, quantidadeGrupos: 1 },
      teams: Object.values(teamsByNorm),
      matches,
    };
  } catch {
    return null;
  }
}

function loadInitialState(): TournamentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TournamentState;
      if (parsed && parsed.config && Array.isArray(parsed.teams) && Array.isArray(parsed.matches)) {
        return {
          config: { ...DEFAULT_CONFIG, ...parsed.config },
          teams: parsed.teams,
          matches: parsed.matches,
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }

  const migrated = migrateLegacyMatches();
  if (migrated) return migrated;

  return {
    config: { ...DEFAULT_CONFIG },
    teams: [],
    matches: [],
  };
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore
  }
  return 'light';
}

export function useTournamentStore() {
  const [state, setState] = useState<TournamentState>(loadInitialState);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const addToast = useCallback((text: string, type: ToastMessage['type'] = 'ok') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const saveTeam = useCallback(
    (team: Team) => {
      setState((prev) => {
        const exists = prev.teams.some((t) => t.id === team.id);
        const teams = exists
          ? prev.teams.map((t) => (t.id === team.id ? team : t))
          : [...prev.teams, team];
        return { ...prev, teams };
      });
      addToast(`Time "${team.nome}" salvo com sucesso.`, 'ok');
    },
    [addToast]
  );

  const deleteTeam = useCallback(
    (teamId: string) => {
      setState((prev) => ({
        ...prev,
        teams: prev.teams.filter((t) => t.id !== teamId),
        matches: prev.matches.filter((m) => m.timeAId !== teamId && m.timeBId !== teamId),
      }));
      addToast('Time e suas partidas vinculadas foram removidos.', 'info');
    },
    [addToast]
  );

  const saveMatch = useCallback(
    (match: Match, silent = false) => {
      setState((prev) => {
        const exists = prev.matches.some((m) => m.id === match.id);
        const baseMatches = exists
          ? prev.matches.map((m) => (m.id === match.id ? match : m))
          : [...prev.matches, match];

        const synced =
          match.fase !== 'grupos'
            ? syncKnockoutProgression(baseMatches, prev.teams, prev.config)
            : baseMatches;

        return { ...prev, matches: synced };
      });
      if (!silent) {
        addToast('Partida atualizada com sucesso.', 'ok');
      }
    },
    [addToast]
  );

  const deleteMatch = useCallback(
    (matchId: string) => {
      setState((prev) => ({
        ...prev,
        matches: prev.matches.filter((m) => m.id !== matchId),
      }));
      addToast('Partida excluída.', 'info');
    },
    [addToast]
  );

  const addMatchesBulk = useCallback(
    (newMatches: Match[]) => {
      if (newMatches.length === 0) {
        addToast('Todos os confrontos possíveis já existem.', 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        matches: [...prev.matches, ...newMatches],
      }));
      addToast(`${newMatches.length} partida(s) gerada(s) na agenda.`, 'ok');
    },
    [addToast]
  );

  const replaceKnockoutMatches = useCallback(
    (knockoutMatches: Match[]) => {
      setState((prev) => ({
        ...prev,
        matches: [
          ...prev.matches.filter((m) => m.fase === 'grupos'),
          ...knockoutMatches,
        ],
      }));
      addToast('Chaveamento do mata-mata gerado!', 'ok');
    },
    [addToast]
  );

  const updateConfig = useCallback(
    (nextConfig: TournamentConfig) => {
      setState((prev) => ({ ...prev, config: nextConfig }));
      addToast('Configurações do campeonato salvas.', 'ok');
    },
    [addToast]
  );

  const loadSampleData = useCallback(() => {
    const sample = createSampleTournament();
    setState(sample);
    addToast('Campeonato de exemplo carregado com 6 turmas e 6 partidas.', 'ok');
  }, [addToast]);

  const resetTournament = useCallback(() => {
    setState({
      config: { ...DEFAULT_CONFIG },
      teams: [],
      matches: [],
    });
    addToast('Campeonato zerado para nova edição.', 'info');
  }, [addToast]);

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interclasse-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Backup JSON baixado.', 'ok');
  }, [state, addToast]);

  const importJson = useCallback(
    (rawText: string) => {
      try {
        const parsed = JSON.parse(rawText) as TournamentState;
        if (!parsed || !parsed.config || !Array.isArray(parsed.teams) || !Array.isArray(parsed.matches)) {
          addToast('Arquivo JSON inválido para o Interclasse.', 'erro');
          return false;
        }
        setState({
          config: { ...DEFAULT_CONFIG, ...parsed.config },
          teams: parsed.teams,
          matches: parsed.matches,
        });
        addToast('Backup importado com sucesso!', 'ok');
        return true;
      } catch {
        addToast('Não foi possível ler o arquivo JSON.', 'erro');
        return false;
      }
    },
    [addToast]
  );

  return {
    state,
    theme,
    toasts,
    toggleTheme,
    addToast,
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
  };
}
