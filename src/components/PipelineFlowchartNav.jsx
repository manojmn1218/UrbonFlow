import React from 'react';
import { LayoutDashboard, Map, Cpu, Search } from 'lucide-react';

const DOCK_ITEMS = [
  {
    index: 0,
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    shortcut: '1',
    icon: LayoutDashboard,
  },
  {
    index: 1,
    id: 'traffic_map',
    label: 'Live GIS Map',
    shortLabel: 'Map',
    shortcut: '2',
    icon: Map,
  },
  {
    index: 2,
    id: 'ai_studio',
    label: 'AI Studio & Analytics',
    shortLabel: 'AI Studio',
    shortcut: '3',
    icon: Cpu,
  },
];

export default function PipelineFlowchartNav({
  currentIndex,
  onSelectIndex,
  onOpenSearch,
}) {
  return (
    <nav
      aria-label="Workspace View Dock"
      className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[450] max-w-[calc(100vw-24px)]"
    >
      <div className="uf-liquid-dock rounded-full p-1.5 flex items-center gap-1 select-none">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentIndex === item.index;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectIndex(item.index)}
              className={`group flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-uf-cta text-uf-cta-ink shadow-sm'
                  : 'text-uf-chrome-muted hover:text-uf-chrome-ink hover:bg-white/10'
              }`}
              title={`${item.label} (Shortcut: ${item.shortcut})`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
              <kbd
                className={`hidden md:inline-flex items-center justify-center w-4 h-4 rounded-full font-mono text-[9px] font-bold transition-colors ${
                  isActive
                    ? 'bg-black/15 text-uf-cta-ink'
                    : 'bg-white/10 text-uf-chrome-muted group-hover:text-uf-chrome-ink'
                }`}
              >
                {item.shortcut}
              </kbd>
            </button>
          );
        })}

        {typeof onOpenSearch === 'function' && (
          <>
            <span
              aria-hidden="true"
              className="w-px h-5 bg-uf-chrome-border/80 mx-1 shrink-0"
            />
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-uf-chrome-muted hover:text-uf-chrome-ink hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              title="Open Quick Search (Ctrl+K)"
              aria-label="Open Quick Search"
            >
              <Search className="w-3.5 h-3.5 shrink-0 text-uf-accent" />
              <span className="hidden lg:inline">Quick Jump</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
