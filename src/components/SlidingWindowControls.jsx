import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function SlidingWindowControls({
  windows,
  currentIndex,
  onSelectIndex,
  onPrev,
  onNext
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
      if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < windows.length) onSelectIndex(idx);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, onPrev, onNext, onSelectIndex, windows.length]);

  return (
    <>
      {currentIndex > 0 && (
        <button
          onClick={onPrev}
          className="fixed left-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-uf-card/95 hover:bg-uf-well text-uf-ink shadow-float border border-uf-border backdrop-blur-xl transition-all duration-200 hover:scale-110 group hidden sm:flex items-center justify-center cursor-pointer"
          title="Previous Window (←)"
        >
          <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
        </button>
      )}

      {currentIndex < windows.length - 1 && (
        <button
          onClick={onNext}
          className="fixed right-3 top-1/2 -translate-y-1/2 z-40 p-2.5 rounded-full bg-uf-card/95 hover:bg-uf-well text-uf-ink shadow-float border border-uf-border backdrop-blur-xl transition-all duration-200 hover:scale-110 group hidden sm:flex items-center justify-center cursor-pointer"
          title="Next Window (→)"
        >
          <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}

      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] pointer-events-auto select-none">
        <div className="bg-uf-card/95 backdrop-blur-2xl border border-uf-border rounded-full px-2.5 py-1.5 shadow-card flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onPrev}
            disabled={currentIndex === 0}
            className="p-1.5 sm:p-2 rounded-full hover:bg-uf-well disabled:opacity-30 disabled:hover:bg-transparent text-uf-muted hover:text-uf-ink transition-colors cursor-pointer"
            title="Slide Left (←)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 bg-uf-well p-1 rounded-2xl overflow-x-auto border border-uf-border">
            {windows.map((win, idx) => {
              const Icon = win.icon;
              const isActive = currentIndex === idx;
              const isPast = currentIndex > idx;

              return (
                <React.Fragment key={win.id}>
                  <button
                    onClick={() => onSelectIndex(idx)}
                    className={`
                      flex items-center gap-1.5 px-3 py-1.5 sm:px-3 sm:py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 whitespace-nowrap cursor-pointer
                      ${isActive
                        ? 'bg-uf-cta text-uf-cta-ink shadow-xs font-bold scale-[1.02]'
                        : isPast
                          ? 'bg-uf-ok-bg/60 text-uf-ok-ink border border-uf-ok-bdr/55 hover:bg-uf-ok-bg'
                          : 'text-uf-muted hover:text-uf-ink hover:bg-uf-card'
                      }
                    `}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-uf-cta-ink' : isPast ? 'text-uf-ok-ink' : 'text-uf-muted'}`} />
                    <span className="hidden sm:inline">{win.label}</span>
                    <span className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                      isActive ? 'bg-black/15 text-uf-cta-ink' : isPast ? 'bg-uf-ok-bg text-uf-ok-ink' : 'bg-uf-elevated text-uf-muted'
                    }`}>
                      0{idx + 1}
                    </span>
                  </button>

                  {idx < windows.length - 1 && (
                    <span className={`text-[9px] font-mono select-none px-0.5 ${
                      isPast
                        ? 'text-uf-ok-ink font-bold'
                        : isActive
                          ? 'text-uf-accent font-bold'
                          : 'text-uf-muted/60'
                    }`}>
                      ➔
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <button
            onClick={onNext}
            disabled={currentIndex === windows.length - 1}
            className="p-1.5 sm:p-2 rounded-full hover:bg-uf-well disabled:opacity-30 disabled:hover:bg-transparent text-uf-muted hover:text-uf-ink transition-colors cursor-pointer"
            title="Slide Right (→)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="hidden lg:flex items-center pl-1 pr-2 border-l border-uf-border text-[10px] font-mono text-uf-muted">
            <span>USE ARROWS ← →</span>
          </div>
        </div>
      </div>
    </>
  );
}
