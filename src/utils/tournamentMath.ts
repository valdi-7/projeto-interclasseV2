import type {
  GoalkeeperRow,
  Match,
  MatchPhase,
  ModalityKey,
  Player,
  PlayerDisciplinaryStatus,
  ScorerRow,
  StandingRow,
  Team,
  TournamentConfig,
  TournamentState,
} from '../types/tournament';

export const MODALITY_PRESETS: Record<
  ModalityKey,
  { label: string; titulares: number; temGoleiro: boolean; duracaoMin: number }
> = {
  futsal: { label: 'Futsal (5x5)', titulares: 5, temGoleiro: true, duracaoMin: 10 },
  society: { label: 'Society (7x7)', titulares: 7, temGoleiro: true, duracaoMin: 15 },
  volei: { label: 'Vôlei (6x6)', titulares: 6, temGoleiro: false, duracaoMin: 15 },
  basquete: { label: 'Basquete (5x5)', titulares: 5, temGoleiro: false, duracaoMin: 10 },
  handebol: { label: 'Handebol (7x7)', titulares: 7, temGoleiro: true, duracaoMin: 15 },
  personalizado: { label: 'Personalizado', titulares: 5, temGoleiro: true, duracaoMin: 10 },
};

export const TEAM_COLORS = [
  { name: 'Esmeralda', hex: '#15803D' },
  { name: 'Azul Real', hex: '#1D4ED8' },
  { name: 'Carmesim', hex: '#DC2626' },
  { name: 'Âmbar', hex: '#D97706' },
  { name: 'Índigo', hex: '#4338CA' },
  { name: 'Ciano', hex: '#0E7490' },
  { name: 'Grafite', hex: '#334155' },
  { name: 'Bordô', hex: '#9F1239' },
];

export const PHASE_LABELS: Record<MatchPhase, string> = {
  grupos: 'Fase de Grupos',
  oitavas: 'Oitavas de Final',
  quartas: 'Quartas de Final',
  semifinal: 'Semifinal',
  terceiro: 'Disputa de 3º Lugar',
  final: 'Final',
};

export const DEFAULT_CONFIG: TournamentConfig = {
  nomeTorneio: 'Interclasse Escolar 2026',
  formato: 'grupos_matamata',
  modalidade: 'futsal',
  titularesPorTime: 5,
  pontosVitoria: 3,
  pontosEmpate: 1,
  quantidadeGrupos: 2,
  classificadosPorGrupo: 2,
  duracaoTempoMinutos: 10,
  limiteAmarelosSuspensao: 2,
  placarWO: 3,
};

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[º°]/g, 'o')
    .replace(/\s+/g, ' ');
}

export function getGroupNames(quantidade: number): string[] {
  const letters = ['A', 'B', 'C', 'D'];
  const count = Math.max(1, Math.min(4, quantidade));
  return letters.slice(0, count).map((l) => `Grupo ${l}`);
}

export function sortMatchesChronologically(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    const keyA = `${a.data || '9999-99-99'} ${a.horario || '99:99'}`;
    const keyB = `${b.data || '9999-99-99'} ${b.horario || '99:99'}`;
    if (keyA !== keyB) return keyA.localeCompare(keyB);
    return a.id.localeCompare(b.id);
  });
}

export function findDuplicatePlayerAcrossTeams(
  playerName: string,
  teams: Team[],
  excludeTeamId?: string
): Team | null {
  const norm = normalizeName(playerName);
  if (!norm) return null;
  for (const team of teams) {
    if (excludeTeamId && team.id === excludeTeamId) continue;
    if (team.jogadores.some((p) => normalizeName(p.nome) === norm)) {
      return team;
    }
  }
  return null;
}

export function getMatchWinnerId(match: Match): string | null {
  if (match.isBye) {
    return match.timeAId || match.timeBId || null;
  }
  if (match.status === 'wo' && match.woVencedorId) {
    return match.woVencedorId;
  }
  if (match.status !== 'finalizado' || !match.placar) return null;
  if (match.placar.a > match.placar.b) return match.timeAId || null;
  if (match.placar.b > match.placar.a) return match.timeBId || null;
  if (match.fase !== 'grupos' && match.penaltis && match.penaltis.a !== match.penaltis.b) {
    return (match.penaltis.a > match.penaltis.b ? match.timeAId : match.timeBId) || null;
  }
  return null;
}

export function getMatchLoserId(match: Match): string | null {
  if (match.isBye) return null;
  const winner = getMatchWinnerId(match);
  if (!winner) return null;
  const loser = winner === match.timeAId ? match.timeBId : match.timeAId;
  return loser || null;
}

export function getEffectiveSecondsRemaining(match: Match): number {
  if (!match.timer.rodando || !match.timer.ultimaAtualizacao) {
    return match.timer.segundosRestantes;
  }
  const elapsed = Math.floor((Date.now() - match.timer.ultimaAtualizacao) / 1000);
  return Math.max(0, match.timer.segundosRestantes - elapsed);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const min = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function calculateDisciplinaryMap(
  teams: Team[],
  matches: Match[],
  config: TournamentConfig
): Record<string, PlayerDisciplinaryStatus> {
  const map: Record<string, PlayerDisciplinaryStatus> = {};

  for (const team of teams) {
    for (const p of team.jogadores) {
      map[p.id] = {
        playerId: p.id,
        teamId: team.id,
        suspenso: false,
        jogosSuspensao: 0,
        motivo: '',
        amarelosNoCiclo: 0,
        totalAmarelos: 0,
        totalVermelhos: 0,
      };
    }
  }

  const ordered = sortMatchesChronologically(matches).filter(
    (m) => !m.isBye && (m.status === 'finalizado' || m.status === 'wo')
  );

  for (const match of ordered) {
    const teamIds = [match.timeAId, match.timeBId];

    // Step 1: Any player with pending suspension whose team completed this match serves 1 game
    for (const st of Object.values(map)) {
      if (teamIds.includes(st.teamId) && st.jogosSuspensao > 0) {
        st.jogosSuspensao = Math.max(0, st.jogosSuspensao - 1);
        if (st.jogosSuspensao === 0) {
          st.suspenso = false;
          st.motivo = '';
        }
      }
    }

    // Step 2: Apply cards earned in this match
    if (match.status === 'finalizado') {
      let yellowsInMatch: Record<string, number> = {};
      for (const card of match.cartoes) {
        const st = map[card.jogadorId];
        if (!st) continue;
        if (card.tipo === 'vermelho') {
          st.totalVermelhos += 1;
          st.jogosSuspensao += 1;
          st.suspenso = true;
          st.motivo = 'Cartão vermelho direto';
        } else {
          st.totalAmarelos += 1;
          st.amarelosNoCiclo += 1;
          yellowsInMatch[card.jogadorId] = (yellowsInMatch[card.jogadorId] || 0) + 1;

          if (yellowsInMatch[card.jogadorId] >= 2) {
            st.jogosSuspensao += 1;
            st.suspenso = true;
            st.motivo = '2 amarelos na mesma partida';
            st.amarelosNoCiclo = 0;
          } else if (st.amarelosNoCiclo >= config.limiteAmarelosSuspensao) {
            st.jogosSuspensao += 1;
            st.suspenso = true;
            st.motivo = `Acúmulo de ${config.limiteAmarelosSuspensao} cartões amarelos`;
            st.amarelosNoCiclo = 0;
          }
        }
      }
    }
  }

  return map;
}

export function calculateStandings(
  teams: Team[],
  matches: Match[],
  config: TournamentConfig
): Record<string, StandingRow[]> {
  const groupNames = getGroupNames(config.quantidadeGrupos);
  const groupMatches = sortMatchesChronologically(matches).filter(
    (m) => m.fase === 'grupos' && (m.status === 'finalizado' || m.status === 'wo') && m.placar
  );

  const grouped: Record<string, StandingRow[]> = {};
  for (const g of groupNames) {
    grouped[g] = [];
  }

  const rowsByTeamId: Record<string, StandingRow> = {};
  for (const team of teams) {
    const groupKey = groupNames.includes(team.grupo) ? team.grupo : groupNames[0];
    const row: StandingRow = {
      team,
      p: 0,
      j: 0,
      v: 0,
      e: 0,
      d: 0,
      gp: 0,
      gc: 0,
      sg: 0,
      aproveitamento: 0,
      ultimos: [],
      amarelos: 0,
      vermelhos: 0,
      fairPlayPts: 0,
    };
    rowsByTeamId[team.id] = row;
    grouped[groupKey].push(row);
  }

  for (const match of groupMatches) {
    const rowA = rowsByTeamId[match.timeAId];
    const rowB = rowsByTeamId[match.timeBId];
    if (!rowA || !rowB || !match.placar) continue;

    const ga = match.placar.a;
    const gb = match.placar.b;

    rowA.j += 1;
    rowB.j += 1;
    rowA.gp += ga;
    rowA.gc += gb;
    rowB.gp += gb;
    rowB.gc += ga;

    if (ga > gb) {
      rowA.p += config.pontosVitoria;
      rowA.v += 1;
      rowB.d += 1;
      rowA.ultimos.push('V');
      rowB.ultimos.push('D');
    } else if (gb > ga) {
      rowB.p += config.pontosVitoria;
      rowB.v += 1;
      rowA.d += 1;
      rowB.ultimos.push('V');
      rowA.ultimos.push('D');
    } else {
      rowA.p += config.pontosEmpate;
      rowB.p += config.pontosEmpate;
      rowA.e += 1;
      rowB.e += 1;
      rowA.ultimos.push('E');
      rowB.ultimos.push('E');
    }

    for (const card of match.cartoes) {
      const target =
        card.timeId === rowA.team.id ? rowA : card.timeId === rowB.team.id ? rowB : null;
      if (!target) continue;
      if (card.tipo === 'amarelo') {
        target.amarelos += 1;
        target.fairPlayPts += 1;
      } else {
        target.vermelhos += 1;
        target.fairPlayPts += 3;
      }
    }
  }

  for (const row of Object.values(rowsByTeamId)) {
    row.sg = row.gp - row.gc;
    const maxPts = row.j * config.pontosVitoria;
    row.aproveitamento = maxPts > 0 ? Math.round((row.p / maxPts) * 100) : 0;
    row.ultimos = row.ultimos.slice(-5);
  }

  const headToHeadCompare = (aId: string, bId: string): number => {
    let ptsA = 0;
    let ptsB = 0;
    let sgA = 0;
    let sgB = 0;
    for (const m of groupMatches) {
      if (!m.placar) continue;
      if (m.timeAId === aId && m.timeBId === bId) {
        sgA += m.placar.a - m.placar.b;
        sgB += m.placar.b - m.placar.a;
        if (m.placar.a > m.placar.b) ptsA += config.pontosVitoria;
        else if (m.placar.b > m.placar.a) ptsB += config.pontosVitoria;
        else {
          ptsA += config.pontosEmpate;
          ptsB += config.pontosEmpate;
        }
      } else if (m.timeAId === bId && m.timeBId === aId) {
        sgB += m.placar.a - m.placar.b;
        sgA += m.placar.b - m.placar.a;
        if (m.placar.a > m.placar.b) ptsB += config.pontosVitoria;
        else if (m.placar.b > m.placar.a) ptsA += config.pontosVitoria;
        else {
          ptsA += config.pontosEmpate;
          ptsB += config.pontosEmpate;
        }
      }
    }
    if (ptsB !== ptsA) return ptsB - ptsA;
    if (sgB !== sgA) return sgB - sgA;
    return 0;
  };

  for (const g of Object.keys(grouped)) {
    grouped[g].sort((x, y) => {
      if (y.p !== x.p) return y.p - x.p;
      if (y.v !== x.v) return y.v - x.v;
      const h2h = headToHeadCompare(x.team.id, y.team.id);
      if (h2h !== 0) return h2h;
      if (y.sg !== x.sg) return y.sg - x.sg;
      if (y.gp !== x.gp) return y.gp - x.gp;
      if (x.fairPlayPts !== y.fairPlayPts) return x.fairPlayPts - y.fairPlayPts;
      return x.team.nome.localeCompare(y.team.nome, 'pt-BR');
    });
  }

  return grouped;
}

export function calculateScorers(teams: Team[], matches: Match[]): ScorerRow[] {
  const teamById = Object.fromEntries(teams.map((t) => [t.id, t]));
  const playerGoals: Record<string, number> = {};
  const playerGames: Record<string, number> = {};

  for (const match of matches) {
    if (match.isBye || match.status !== 'finalizado') continue;
    const teamA = teamById[match.timeAId];
    const teamB = teamById[match.timeBId];

    const playedA =
      match.escalacaoA.length > 0
        ? match.escalacaoA
        : teamA?.jogadores.map((j) => j.id) ?? [];
    const playedB =
      match.escalacaoB.length > 0
        ? match.escalacaoB
        : teamB?.jogadores.map((j) => j.id) ?? [];

    for (const pid of new Set([...playedA, ...playedB])) {
      playerGames[pid] = (playerGames[pid] || 0) + 1;
    }

    for (const goal of match.gols) {
      if (goal.golContra || !goal.autorId) continue;
      playerGoals[goal.autorId] = (playerGoals[goal.autorId] || 0) + 1;
    }
  }

  const rows: ScorerRow[] = [];
  for (const team of teams) {
    for (const player of team.jogadores) {
      const gols = playerGoals[player.id] || 0;
      if (gols <= 0) continue;
      const jogos = Math.max(1, playerGames[player.id] || 0);
      rows.push({
        player,
        team,
        jogos,
        gols,
        media: Number((gols / jogos).toFixed(2)),
      });
    }
  }

  return rows.sort(
    (a, b) =>
      b.gols - a.gols ||
      b.media - a.media ||
      a.jogos - b.jogos ||
      a.player.nome.localeCompare(b.player.nome, 'pt-BR')
  );
}

export function calculateGoalkeepers(teams: Team[], matches: Match[]): GoalkeeperRow[] {
  const rows: GoalkeeperRow[] = [];

  for (const team of teams) {
    const gk =
      team.jogadores.find((j) => j.posicao === 'Goleiro') ?? team.jogadores[0];
    if (!gk) continue;

    let jogos = 0;
    let golsSofridos = 0;
    let semSofrerGol = 0;

    for (const match of matches) {
      if (match.isBye || match.status !== 'finalizado' || !match.placar) continue;
      if (match.timeAId !== team.id && match.timeBId !== team.id) continue;

      const lineups = match.timeAId === team.id ? match.escalacaoA : match.escalacaoB;
      if (lineups.length > 0 && !lineups.includes(gk.id)) {
        // Fallback: if another player on the team is Goleiro and played, still track primary GK if no other
        const altGk = team.jogadores.find(
          (j) => lineups.includes(j.id) && j.posicao === 'Goleiro'
        );
        if (!altGk && lineups.length > 0) {
          // Team played without explicitly checking GK; still count team's conceded goals for primary GK if desired
        }
      }

      const conceded = match.timeAId === team.id ? match.placar.b : match.placar.a;
      jogos += 1;
      golsSofridos += conceded;
      if (conceded === 0) semSofrerGol += 1;
    }

    if (jogos > 0) {
      rows.push({
        player: gk,
        team,
        jogos,
        golsSofridos,
        media: Number((golsSofridos / jogos).toFixed(2)),
        semSofrerGol,
      });
    }
  }

  return rows.sort(
    (a, b) =>
      a.media - b.media ||
      a.golsSofridos - b.golsSofridos ||
      b.semSofrerGol - a.semSofrerGol ||
      b.jogos - a.jogos
  );
}

export function generateRoundRobinMatches(params: {
  teams: Team[];
  existingMatches: Match[];
  config: TournamentConfig;
  data: string;
  horarioInicio: string;
  intervaloMinutos: number;
  quadras: string[];
}): Match[] {
  const { teams, existingMatches, config, data, horarioInicio, intervaloMinutos, quadras } =
    params;

  const groupNames = getGroupNames(config.quantidadeGrupos);
  const existingPairs = new Set(
    existingMatches
      .filter((m) => m.fase === 'grupos')
      .map((m) => [m.timeAId, m.timeBId].sort().join('__'))
  );

  const generated: Match[] = [];
  const [startH, startM] = horarioInicio.split(':').map((n) => parseInt(n, 10) || 0);
  let slotIndex = 0;

  const formatSlotTime = (idx: number) => {
    const totalMin = startH * 60 + startM + Math.floor(idx / Math.max(1, quadras.length)) * intervaloMinutos;
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  for (const group of groupNames) {
    const groupTeams = teams.filter((t) =>
      groupNames.includes(t.grupo) ? t.grupo === group : group === groupNames[0]
    );
    if (groupTeams.length < 2) continue;

    // Circle method round-robin for even/odd teams
    const list: (Team | null)[] = [...groupTeams];
    if (list.length % 2 !== 0) list.push(null);

    const n = list.length;
    const rounds = n - 1;

    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n / 2; i++) {
        const home = list[i];
        const away = list[n - 1 - i];
        if (!home || !away) continue;

        const pairKey = [home.id, away.id].sort().join('__');
        if (existingPairs.has(pairKey)) continue;
        existingPairs.add(pairKey);

        const quadra = quadras[slotIndex % Math.max(1, quadras.length)] || 'Quadra Principal';
        const horario = formatSlotTime(slotIndex);
        slotIndex += 1;

        generated.push({
          id: createId('match'),
          timeAId: home.id,
          timeBId: away.id,
          escalacaoA: home.jogadores.filter((j) => j.titular).map((j) => j.id),
          escalacaoB: away.jogadores.filter((j) => j.titular).map((j) => j.id),
          fase: 'grupos',
          grupo: group,
          data,
          horario,
          quadra,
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
      }

      // Rotate all except index 0
      const fixed = list[0];
      const rest = list.slice(1);
      const last = rest.pop()!;
      list.splice(0, list.length, fixed, last, ...rest);
    }
  }

  return generated;
}

export type KnockoutSeedMode = 'aleatorio' | 'cadastro' | 'classificacao';

function getBracketSeedSlots(bracketSize: 2 | 4 | 8 | 16): number[] {
  if (bracketSize === 2) return [0, 1];
  if (bracketSize === 4) return [0, 3, 1, 2];
  if (bracketSize === 8) return [0, 7, 3, 4, 2, 5, 1, 6];
  return [0, 15, 7, 8, 3, 12, 4, 11, 2, 13, 5, 10, 1, 14, 6, 9];
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateKnockoutMatches(params: {
  teams: Team[];
  standings: Record<string, StandingRow[]>;
  config: TournamentConfig;
  seedMode: KnockoutSeedMode;
  teamCountLimit?: number;
  incluirTerceiro?: boolean;
  data: string;
  horarioInicio: string;
  intervaloMinutos?: number;
  quadras?: string[];
}): Match[] {
  const {
    teams,
    standings,
    config,
    seedMode,
    teamCountLimit,
    incluirTerceiro = true,
    data,
    horarioInicio,
    intervaloMinutos = 25,
    quadras = ['Quadra Principal'],
  } = params;

  let orderedTeams: Team[] = [];

  if (seedMode === 'classificacao') {
    const groupKeys = Object.keys(standings);
    if (groupKeys.length === 2 && (!teamCountLimit || teamCountLimit === 4)) {
      const gA = standings[groupKeys[0]] || [];
      const gB = standings[groupKeys[1]] || [];
      if (gA[0] && gB[1] && gB[0] && gA[1]) {
        // Pre-ordered for classic cross-seeding in size=4: [0]=1A, [3]=2B, [1]=1B, [2]=2A -> [1A, 1B, 2A, 2B]
        orderedTeams = [gA[0].team, gB[0].team, gA[1].team, gB[1].team];
      }
    }
    if (orderedTeams.length === 0) {
      orderedTeams = Object.values(standings)
        .flat()
        .sort((x, y) => y.p - x.p || y.v - x.v || y.sg - x.sg || y.gp - x.gp)
        .map((r) => r.team);
    }
  } else if (seedMode === 'aleatorio') {
    orderedTeams = shuffleArray(teams);
  } else {
    orderedTeams = [...teams];
  }

  const maxSupported = Math.min(16, teamCountLimit ?? orderedTeams.length);
  const selected = orderedTeams.slice(0, maxSupported);
  if (selected.length < 2) return [];

  const bracketSize: 2 | 4 | 8 | 16 =
    selected.length <= 2
      ? 2
      : selected.length <= 4
        ? 4
        : selected.length <= 8
          ? 8
          : 16;

  const seedSlots = getBracketSeedSlots(bracketSize);
  const [startH, startM] = horarioInicio.split(':').map((n) => parseInt(n, 10) || 0);
  let realMatchIdx = 0;

  const nextSchedule = () => {
    const qList = quadras.length > 0 ? quadras : ['Quadra Principal'];
    const quadra = qList[realMatchIdx % qList.length];
    const totalMin =
      startH * 60 + startM + Math.floor(realMatchIdx / qList.length) * intervaloMinutos;
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    realMatchIdx += 1;
    return {
      horario: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      quadra,
    };
  };

  const makeEmptyMatch = (
    fase: MatchPhase,
    ordemChave: number,
    teamA: Team | null,
    teamB: Team | null,
    isBye = false
  ): Match => {
    const sched = isBye
      ? { horario: horarioInicio, quadra: quadras[0] || 'Quadra Principal' }
      : nextSchedule();
    return {
      id: createId('ko'),
      timeAId: teamA?.id ?? '',
      timeBId: teamB?.id ?? '',
      escalacaoA: teamA ? teamA.jogadores.filter((j) => j.titular).map((j) => j.id) : [],
      escalacaoB: teamB ? teamB.jogadores.filter((j) => j.titular).map((j) => j.id) : [],
      fase,
      ordemChave,
      isBye,
      data,
      horario: sched.horario,
      quadra: sched.quadra,
      status: isBye ? 'finalizado' : 'agendado',
      placar: null,
      penaltis: null,
      gols: [],
      cartoes: [],
      timer: {
        periodo: 1,
        segundosRestantes: config.duracaoTempoMinutos * 60,
        rodando: false,
      },
    };
  };

  const phasesBySize: Record<2 | 4 | 8 | 16, MatchPhase[]> = {
    2: ['final'],
    4: ['semifinal', 'final'],
    8: ['quartas', 'semifinal', 'final'],
    16: ['oitavas', 'quartas', 'semifinal', 'final'],
  };

  const rounds = phasesBySize[bracketSize];
  const allMatches: Match[] = [];

  // First round with seeded teams and BYEs
  const firstPhase = rounds[0];
  const pairCount = bracketSize / 2;
  for (let i = 0; i < pairCount; i++) {
    const teamA = selected[seedSlots[i * 2]] ?? null;
    const teamB = selected[seedSlots[i * 2 + 1]] ?? null;
    const isBye = !teamA || !teamB;
    allMatches.push(makeEmptyMatch(firstPhase, i, teamA, teamB, isBye));
  }

  // Subsequent rounds (pre-created empty slots so the full bracket tree appears immediately)
  for (let r = 1; r < rounds.length; r++) {
    const phase = rounds[r];
    const count = bracketSize / Math.pow(2, r + 1);
    for (let i = 0; i < count; i++) {
      allMatches.push(makeEmptyMatch(phase, i, null, null, false));
    }
    if (phase === 'final' && incluirTerceiro && bracketSize >= 4) {
      allMatches.push(makeEmptyMatch('terceiro', 0, null, null, false));
    }
  }

  return syncKnockoutProgression(allMatches, teams, config);
}

export function syncKnockoutProgression(
  matches: Match[],
  teams: Team[],
  config: TournamentConfig
): Match[] {
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const updated = matches.map((m) => ({ ...m }));

  const getTeamLineup = (teamId: string) =>
    teamId ? teamMap[teamId]?.jogadores.filter((j) => j.titular).map((j) => j.id) ?? [] : [];

  const transitions: { prev: MatchPhase; next: MatchPhase }[] = [
    { prev: 'oitavas', next: 'quartas' },
    { prev: 'quartas', next: 'semifinal' },
    { prev: 'semifinal', next: 'final' },
  ];

  for (const { prev, next } of transitions) {
    const prevMatches = updated
      .filter((m) => m.fase === prev)
      .sort((a, b) => (a.ordemChave ?? 0) - (b.ordemChave ?? 0));

    if (prevMatches.length === 0) continue;

    let nextMatches = updated
      .filter((m) => m.fase === next)
      .sort((a, b) => (a.ordemChave ?? 0) - (b.ordemChave ?? 0));

    // Legacy fallback: create next round slots if they weren't pre-created
    if (nextMatches.length === 0) {
      const targetCount = Math.ceil(prevMatches.length / 2);
      const baseDate =
        prevMatches[prevMatches.length - 1]?.data || new Date().toISOString().slice(0, 10);
      const baseQuadra = prevMatches[0]?.quadra || 'Quadra Principal';
      for (let i = 0; i < targetCount; i++) {
        const created: Match = {
          id: createId('ko'),
          timeAId: '',
          timeBId: '',
          escalacaoA: [],
          escalacaoB: [],
          fase: next,
          ordemChave: i,
          data: baseDate,
          horario: '15:00',
          quadra: baseQuadra,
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
        };
        updated.push(created);
        nextMatches.push(created);
      }
    }

    // Slot-by-slot automatic advancement
    for (let i = 0; i < prevMatches.length; i++) {
      const winnerId = getMatchWinnerId(prevMatches[i]) ?? '';
      const targetIndex = Math.floor(i / 2);
      const targetMatch = nextMatches.find((m) => (m.ordemChave ?? 0) === targetIndex) ?? nextMatches[targetIndex];
      if (!targetMatch) continue;

      // Only auto-update future slot if the next match hasn't been started/finished yet
      if (targetMatch.status === 'agendado') {
        if (i % 2 === 0 && targetMatch.timeAId !== winnerId) {
          targetMatch.timeAId = winnerId;
          targetMatch.escalacaoA = getTeamLineup(winnerId);
        } else if (i % 2 === 1 && targetMatch.timeBId !== winnerId) {
          targetMatch.timeBId = winnerId;
          targetMatch.escalacaoB = getTeamLineup(winnerId);
        }
      }
    }

    // 3rd place match feeds from semifinal losers
    if (prev === 'semifinal' && prevMatches.length === 2) {
      const terceiro = updated.find((m) => m.fase === 'terceiro');
      if (terceiro && terceiro.status === 'agendado') {
        const l0 = getMatchLoserId(prevMatches[0]) ?? '';
        const l1 = getMatchLoserId(prevMatches[1]) ?? '';
        if (terceiro.timeAId !== l0) {
          terceiro.timeAId = l0;
          terceiro.escalacaoA = getTeamLineup(l0);
        }
        if (terceiro.timeBId !== l1) {
          terceiro.timeBId = l1;
          terceiro.escalacaoB = getTeamLineup(l1);
        }
      }
    }
  }

  return updated;
}

export function createSampleTournament(): TournamentState {
  const today = new Date().toISOString().slice(0, 10);

  const makePlayers = (prefix: string, names: string[]): Player[] =>
    names.map((nome, idx) => ({
      id: `${prefix}_p${idx + 1}`,
      nome,
      numero: String(idx === 0 ? 1 : idx + 6),
      posicao: idx === 0 ? 'Goleiro' : 'Linha',
      titular: idx < 5,
    }));

  const teams: Team[] = [
    {
      id: 't_1a',
      nome: '1º Ano A',
      sigla: '1A',
      cor: '#15803D',
      grupo: 'Grupo A',
      jogadores: makePlayers('1a', [
        'Lucas Mendes',
        'Gabriel Costa',
        'Matheus Silva',
        'Rafael Souza',
        'Pedro Rocha',
        'Tiago Lima',
      ]),
    },
    {
      id: 't_2a',
      nome: '2º Ano A',
      sigla: '2A',
      cor: '#1D4ED8',
      grupo: 'Grupo A',
      jogadores: makePlayers('2a', [
        'Bruno Alves',
        'Kauã Pereira',
        'Enzo Oliveira',
        'Vitor Hugo',
        'Daniel Santos',
        'Igor Ramos',
      ]),
    },
    {
      id: 't_3a',
      nome: '3º Ano A',
      sigla: '3A',
      cor: '#DC2626',
      grupo: 'Grupo A',
      jogadores: makePlayers('3a', [
        'Felipe Duarte',
        'Gustavo Brito',
        'Arthur Gomes',
        'Caio Ferreira',
        'Murilo Dias',
      ]),
    },
    {
      id: 't_1b',
      nome: '1º Ano B',
      sigla: '1B',
      cor: '#D97706',
      grupo: 'Grupo B',
      jogadores: makePlayers('1b', [
        'Heitor Nunes',
        'Davi Teixeira',
        'Bernardo Cruz',
        'Samuel Barbosa',
        'Yuri Monteiro',
      ]),
    },
    {
      id: 't_2b',
      nome: '2º Ano B',
      sigla: '2B',
      cor: '#4338CA',
      grupo: 'Grupo B',
      jogadores: makePlayers('2b', [
        'João Vitor',
        'Luan Carvalho',
        'Nicolas Moreira',
        'Henrique Melo',
        'André Cunha',
      ]),
    },
    {
      id: 't_3b',
      nome: '3º Ano B',
      sigla: '3B',
      cor: '#0E7490',
      grupo: 'Grupo B',
      jogadores: makePlayers('3b', [
        'Vinícius Lopes',
        'Eduardo Cardoso',
        'Thiago Vieira',
        'Leonardo Pires',
        'Rodrigo Castro',
      ]),
    },
  ];

  const matches: Match[] = [
    {
      id: 'm_1',
      timeAId: 't_1a',
      timeBId: 't_2a',
      escalacaoA: teams[0].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[1].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo A',
      data: today,
      horario: '08:30',
      quadra: 'Quadra Principal',
      status: 'finalizado',
      placar: { a: 3, b: 1 },
      gols: [
        { id: 'g1', timeId: 't_1a', autorId: '1a_p2', golContra: false, minuto: 4 },
        { id: 'g2', timeId: 't_1a', autorId: '1a_p3', golContra: false, minuto: 9 },
        { id: 'g3', timeId: 't_2a', autorId: '2a_p3', golContra: false, minuto: 13 },
        { id: 'g4', timeId: 't_1a', autorId: '1a_p2', golContra: false, minuto: 18 },
      ],
      cartoes: [
        { id: 'c1', timeId: 't_2a', jogadorId: '2a_p4', tipo: 'amarelo', minuto: 11 },
      ],
      timer: { periodo: 2, segundosRestantes: 0, rodando: false },
    },
    {
      id: 'm_2',
      timeAId: 't_3a',
      timeBId: 't_1a',
      escalacaoA: teams[2].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[0].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo A',
      data: today,
      horario: '09:00',
      quadra: 'Quadra Principal',
      status: 'finalizado',
      placar: { a: 2, b: 2 },
      gols: [
        { id: 'g5', timeId: 't_3a', autorId: '3a_p2', golContra: false, minuto: 3 },
        { id: 'g6', timeId: 't_1a', autorId: '1a_p2', golContra: false, minuto: 8 },
        { id: 'g7', timeId: 't_3a', autorId: '3a_p4', golContra: false, minuto: 14 },
        { id: 'g8', timeId: 't_1a', autorId: '1a_p4', golContra: false, minuto: 19 },
      ],
      cartoes: [
        { id: 'c2', timeId: 't_3a', jogadorId: '3a_p3', tipo: 'vermelho', minuto: 17 },
      ],
      timer: { periodo: 2, segundosRestantes: 0, rodando: false },
    },
    {
      id: 'm_3',
      timeAId: 't_1b',
      timeBId: 't_2b',
      escalacaoA: teams[3].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[4].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo B',
      data: today,
      horario: '09:30',
      quadra: 'Quadra Coberta',
      status: 'finalizado',
      placar: { a: 1, b: 0 },
      gols: [
        { id: 'g9', timeId: 't_1b', autorId: '1b_p2', golContra: false, minuto: 12 },
      ],
      cartoes: [],
      timer: { periodo: 2, segundosRestantes: 0, rodando: false },
    },
    {
      id: 'm_4',
      timeAId: 't_2b',
      timeBId: 't_3b',
      escalacaoA: teams[4].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[5].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo B',
      data: today,
      horario: '10:00',
      quadra: 'Quadra Coberta',
      status: 'finalizado',
      placar: { a: 2, b: 4 },
      gols: [
        { id: 'g10', timeId: 't_3b', autorId: '3b_p2', golContra: false, minuto: 2 },
        { id: 'g11', timeId: 't_3b', autorId: '3b_p2', golContra: false, minuto: 7 },
        { id: 'g12', timeId: 't_2b', autorId: '2b_p3', golContra: false, minuto: 10 },
        { id: 'g13', timeId: 't_3b', autorId: '3b_p3', golContra: false, minuto: 15 },
        { id: 'g14', timeId: 't_2b', autorId: '2b_p2', golContra: false, minuto: 16 },
        { id: 'g15', timeId: 't_3b', autorId: '3b_p4', golContra: false, minuto: 19 },
      ],
      cartoes: [],
      timer: { periodo: 2, segundosRestantes: 0, rodando: false },
    },
    {
      id: 'm_5',
      timeAId: 't_2a',
      timeBId: 't_3a',
      escalacaoA: teams[1].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[2].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo A',
      data: today,
      horario: '10:30',
      quadra: 'Quadra Principal',
      status: 'ao_vivo',
      placar: { a: 1, b: 1 },
      gols: [
        { id: 'g16', timeId: 't_2a', autorId: '2a_p2', golContra: false, minuto: 5 },
        { id: 'g17', timeId: 't_3a', autorId: '3a_p2', golContra: false, minuto: 8 },
      ],
      cartoes: [],
      timer: { periodo: 1, segundosRestantes: 245, rodando: false },
    },
    {
      id: 'm_6',
      timeAId: 't_3b',
      timeBId: 't_1b',
      escalacaoA: teams[5].jogadores.slice(0, 5).map((p) => p.id),
      escalacaoB: teams[3].jogadores.slice(0, 5).map((p) => p.id),
      fase: 'grupos',
      grupo: 'Grupo B',
      data: today,
      horario: '11:00',
      quadra: 'Quadra Coberta',
      status: 'agendado',
      placar: null,
      gols: [],
      cartoes: [],
      timer: { periodo: 1, segundosRestantes: 600, rodando: false },
    },
  ];

  return {
    config: { ...DEFAULT_CONFIG },
    teams,
    matches,
  };
}
