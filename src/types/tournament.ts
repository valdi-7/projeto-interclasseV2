export type ModalityKey =
  | 'futsal'
  | 'society'
  | 'volei'
  | 'basquete'
  | 'handebol'
  | 'personalizado';

export type TournamentFormat = 'grupos_matamata' | 'matamata';

export type MatchPhase =
  | 'grupos'
  | 'oitavas'
  | 'quartas'
  | 'semifinal'
  | 'terceiro'
  | 'final';

export type MatchStatus = 'agendado' | 'ao_vivo' | 'finalizado' | 'wo';

export type TabId =
  | 'times'
  | 'marcar'
  | 'jogos'
  | 'tabela'
  | 'artilharia'
  | 'matamata';

export interface Player {
  id: string;
  nome: string;
  numero?: string;
  posicao: 'Goleiro' | 'Linha';
  titular: boolean;
}

export interface Team {
  id: string;
  nome: string;
  sigla: string;
  cor: string;
  grupo: string;
  jogadores: Player[];
}

export interface GoalEvent {
  id: string;
  timeId: string;
  autorId: string | null;
  golContra: boolean;
  minuto?: number;
}

export interface CardEvent {
  id: string;
  timeId: string;
  jogadorId: string;
  tipo: 'amarelo' | 'vermelho';
  minuto?: number;
}

export interface MatchTimer {
  periodo: 1 | 2;
  segundosRestantes: number;
  rodando: boolean;
  ultimaAtualizacao?: number;
}

export interface Match {
  id: string;
  timeAId: string;
  timeBId: string;
  escalacaoA: string[];
  escalacaoB: string[];
  fase: MatchPhase;
  grupo?: string;
  ordemChave?: number;
  isBye?: boolean;
  data: string;
  horario: string;
  quadra: string;
  status: MatchStatus;
  woVencedorId?: string;
  placar: { a: number; b: number } | null;
  penaltis?: { a: number; b: number } | null;
  gols: GoalEvent[];
  cartoes: CardEvent[];
  timer: MatchTimer;
}

export interface TournamentConfig {
  nomeTorneio: string;
  formato: TournamentFormat;
  modalidade: ModalityKey;
  titularesPorTime: number;
  pontosVitoria: number;
  pontosEmpate: number;
  quantidadeGrupos: number;
  classificadosPorGrupo: number;
  duracaoTempoMinutos: number;
  limiteAmarelosSuspensao: number;
  placarWO: number;
}

export interface TournamentState {
  config: TournamentConfig;
  teams: Team[];
  matches: Match[];
}

export interface StandingRow {
  team: Team;
  p: number;
  j: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
  sg: number;
  aproveitamento: number;
  ultimos: ('V' | 'E' | 'D')[];
  amarelos: number;
  vermelhos: number;
  fairPlayPts: number;
}

export interface ScorerRow {
  player: Player;
  team: Team;
  jogos: number;
  gols: number;
  media: number;
}

export interface GoalkeeperRow {
  player: Player;
  team: Team;
  jogos: number;
  golsSofridos: number;
  media: number;
  semSofrerGol: number;
}

export interface PlayerDisciplinaryStatus {
  playerId: string;
  teamId: string;
  suspenso: boolean;
  jogosSuspensao: number;
  motivo: string;
  amarelosNoCiclo: number;
  totalAmarelos: number;
  totalVermelhos: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'ok' | 'erro' | 'info';
}
