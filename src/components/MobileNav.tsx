import {
  Award,
  CalendarPlus,
  GitBranch,
  ListChecks,
  Table2,
  Users,
} from 'lucide-react';
import type { TabId } from '../types/tournament';

interface MobileNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  pendingCount: number;
  showStandings: boolean;
}

const MOBILE_ITEMS: { id: TabId; label: string; icon: typeof Users }[] = [
  { id: 'times', label: 'Times', icon: Users },
  { id: 'marcar', label: 'Marcar', icon: CalendarPlus },
  { id: 'jogos', label: 'Jogos', icon: ListChecks },
  { id: 'tabela', label: 'Tabela', icon: Table2 },
  { id: 'artilharia', label: 'Gols', icon: Award },
  { id: 'matamata', label: 'Chave', icon: GitBranch },
];

export function MobileNav({
  activeTab,
  onSelectTab,
  pendingCount,
  showStandings,
}: MobileNavProps) {
  const items = showStandings
    ? MOBILE_ITEMS
    : MOBILE_ITEMS.filter((i) => i.id !== 'tabela');

  return (
    <nav
      aria-label="Navegação móvel"
      className={`no-print fixed right-0 bottom-0 left-0 z-40 grid h-14 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 md:hidden ${
        showStandings ? 'grid-cols-6' : 'grid-cols-5'
      }`}
    >
      {items.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTab(id)}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold tracking-tight transition-colors ${
              isActive
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <div className="relative">
              <Icon className="h-5 w-5" />
              {id === 'jogos' && pendingCount > 0 && (
                <span className="font-mono-num absolute -top-1.5 -right-2.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  {pendingCount}
                </span>
              )}
            </div>
            <span className="whitespace-nowrap">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
