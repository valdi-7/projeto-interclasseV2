import { useRef, useState } from 'react';
import { Download, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import type { ModalityKey, TournamentConfig } from '../types/tournament';
import { MODALITY_PRESETS } from '../utils/tournamentMath';

interface SettingsModalProps {
  config: TournamentConfig;
  onSaveConfig: (next: TournamentConfig) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => boolean;
  onLoadSample: () => void;
  onResetTournament: () => void;
  onClose: () => void;
}

export function SettingsModal({
  config,
  onSaveConfig,
  onExportJson,
  onImportJson,
  onLoadSample,
  onResetTournament,
  onClose,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<TournamentConfig>({ ...config });
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleModalityChange = (mod: ModalityKey) => {
    const preset = MODALITY_PRESETS[mod];
    setDraft((prev) => ({
      ...prev,
      modalidade: mod,
      titularesPorTime: preset.titulares,
      duracaoTempoMinutos: preset.duracaoMin,
    }));
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const ok = onImportJson(reader.result);
        if (ok) onClose();
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações do campeonato"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Configurações do Torneio
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-5"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nome do evento / campeonato
            </label>
            <input
              type="text"
              value={draft.nomeTorneio}
              onChange={(e) =>
                setDraft({ ...draft, nomeTorneio: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Formato do campeonato
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, formato: 'grupos_matamata' })
                }
                className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                  draft.formato === 'grupos_matamata'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <div className="font-bold">Grupos + Mata-mata</div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  Tabela por pontos e fase final
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, formato: 'matamata' })}
                className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                  draft.formato === 'matamata'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <div className="font-bold">100% Mata-mata</div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  Chaveamento direto com avanço automático
                </div>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Modalidade esportiva
              </label>
              <select
                value={draft.modalidade}
                onChange={(e) =>
                  handleModalityChange(e.target.value as ModalityKey)
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {(Object.keys(MODALITY_PRESETS) as ModalityKey[]).map((k) => (
                  <option key={k} value={k}>
                    {MODALITY_PRESETS[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Titulares por time
              </label>
              <input
                type="number"
                min={2}
                max={15}
                value={draft.titularesPorTime}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    titularesPorTime: Math.max(2, Number(e.target.value) || 5),
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {draft.formato === 'grupos_matamata' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Quantidade de grupos
                  </label>
                  <select
                    value={draft.quantidadeGrupos}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        quantidadeGrupos: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value={1}>1 Grupo (Pontos corridos)</option>
                    <option value={2}>2 Grupos (A e B)</option>
                    <option value={3}>3 Grupos (A, B e C)</option>
                    <option value={4}>4 Grupos (A, B, C e D)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Classificados por grupo
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={draft.classificadosPorGrupo}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        classificadosPorGrupo: Math.max(1, Number(e.target.value) || 2),
                      })
                    }
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Pontos por vitória
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={draft.pontosVitoria}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pontosVitoria: Math.max(1, Number(e.target.value) || 3),
                      })
                    }
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Pontos por empate
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={draft.pontosEmpate}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pontosEmpate: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Duração de cada tempo (min)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={draft.duracaoTempoMinutos}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    duracaoTempoMinutos: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Amarelos para suspensão
              </label>
              <input
                type="number"
                min={2}
                max={5}
                value={draft.limiteAmarelosSuspensao}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    limiteAmarelosSuspensao: Math.max(2, Number(e.target.value) || 2),
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Dados, Backup e Reset */}
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dados & Backup Local
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Download className="h-4 w-4" />
                <span>Exportar JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Upload className="h-4 w-4" />
                <span>Importar JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileImport}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => {
                  onLoadSample();
                  onClose();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-600/40 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <Sparkles className="h-4 w-4" />
                <span>Carregar exemplo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (confirmReset) {
                    onResetTournament();
                    setConfirmReset(false);
                    onClose();
                  } else {
                    setConfirmReset(true);
                    setTimeout(() => setConfirmReset(false), 3500);
                  }
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  confirmReset
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-red-300 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {confirmReset ? 'Clique de novo para zerar tudo' : 'Zerar campeonato'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
            >
              Salvar configurações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
