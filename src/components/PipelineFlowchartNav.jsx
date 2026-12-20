import React from 'react';
import { 
  LayoutDashboard, 
  Map, 
  Cpu, 
  ArrowRight, 
  Workflow,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const PIPELINE_STEPS = [
  {
    index: 0,
    id: 'overview',
    number: '01',
    phase: 'DATA INGESTION',
    title: 'Overview Deck',
    subtitle: 'City Sensor Feeds & KPIs',
    icon: LayoutDashboard,
    badge: 'Live Operations'
  },
  {
    index: 1,
    id: 'traffic_map',
    number: '02',
    phase: 'SPATIAL GIS',
    title: 'Live GIS Map',
    subtitle: 'Point A ➔ B Routing & Flow',
    icon: Map,
    badge: 'Real-Time Vector'
  },
  {
    index: 2,
    id: 'ai_studio',
    number: '03',
    phase: 'DEEP INTELLIGENCE',
    title: 'AI Studio & Analytics',
    subtitle: 'Forecasting, Heatmaps & Validation',
    icon: Cpu,
    badge: 'Neural Engine'
  }
];

export default function PipelineFlowchartNav({
  currentIndex,
  onSelectIndex
}) {
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  return (
    <div className="w-full bg-[#FAFAFC]/90 backdrop-blur-xl border-b border-[#E2E2E8] shadow-2xs z-20 transition-all select-none">
      {/* Top Flowchart Header Bar */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-[#111318] text-[#DFBD74] border border-[#C9A45C]/40 shadow-2xs">
            <Workflow className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#111318]">
            AI Traffic Engineering Pipeline
          </span>
          <span className="text-[10px] text-[#52525B] font-mono hidden md:inline">
            • City Ingestion ➔ Spatial GIS Routing ➔ Deep Intelligence
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Step Previous & Next Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
              className="p-1 rounded-lg text-[#52525B] hover:text-[#111318] hover:bg-[#F4F4F6] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              title="Previous Pipeline Stage (←)"
              aria-label="Previous Pipeline Stage"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-[#111318] px-1">
              Stage {currentIndex + 1} of 3: {PIPELINE_STEPS[currentIndex]?.title}
            </span>
            <button
              type="button"
              onClick={() => onSelectIndex(Math.min(PIPELINE_STEPS.length - 1, currentIndex + 1))}
              disabled={currentIndex === PIPELINE_STEPS.length - 1}
              className="p-1 rounded-lg text-[#52525B] hover:text-[#111318] hover:bg-[#F4F4F6] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              title="Next Pipeline Stage (→)"
              aria-label="Next Pipeline Stage"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded-lg text-[#52525B] hover:text-[#111318] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
            title={isCollapsed ? "Expand Flowchart" : "Collapse Flowchart"}
            aria-label={isCollapsed ? "Expand Flowchart" : "Collapse Flowchart"}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Visual Pipeline Progress Bar Connecting All Stages */}
      <div className="w-full bg-[#E6E6EA]/60 h-1 relative overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-[#A47E3B] via-[#15803D] to-[#111318] transition-all duration-500 ease-out"
          style={{ width: `${((currentIndex + 1) / PIPELINE_STEPS.length) * 100}%` }}
        />
      </div>

      {/* Connected Flowchart Stage Boxes */}
      {!isCollapsed && (
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 pb-3 pt-1.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-[760px] lg:min-w-0 justify-between">
            {PIPELINE_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = currentIndex === step.index;
              const isCompleted = currentIndex > step.index;
              const isLast = idx === PIPELINE_STEPS.length - 1;

              return (
                <React.Fragment key={step.id}>
                  {/* Flowchart Node Box */}
                  <button
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    onClick={() => onSelectIndex(step.index)}
                    className={`
                      group relative flex-1 text-left p-2.5 sm:p-3 rounded-2xl border transition-all duration-300 cursor-pointer
                      ${isActive 
                        ? 'noir-velvet border-[#C9A45C]/80 ring-1 ring-[#DFBD74]/40 scale-[1.01]' 
                        : isCompleted
                          ? 'bg-[#ECFDF5] hover:bg-[#D1FAE5] border-[#6EE7B7] text-[#111318]'
                          : 'bg-white/85 hover:bg-white border-[#D4D4DC] text-[#52525B] hover:text-[#111318] hover:border-[#C9A45C]/60 shadow-2xs'
                      }
                    `}
                  >
                    {/* Top Phase Ribbon */}
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[9px] font-mono font-bold tracking-widest uppercase ${
                        isActive ? 'text-[#DFBD74]' : isCompleted ? 'text-[#15803D]' : 'text-[#8A651D]'
                      }`}>
                        STEP {step.number} • {step.phase}
                      </span>
                    </div>

                    {/* Step Title & Icon */}
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-xl shrink-0 transition-all ${
                        isActive 
                          ? 'bg-[#C9A45C]/20 text-[#DFBD74] border border-[#C9A45C]/50' 
                          : isCompleted 
                            ? 'bg-[#D1FAE5] text-[#166534]' 
                            : 'bg-[#F4F4F6] text-[#27272A] group-hover:bg-[#111318] group-hover:text-[#DFBD74]'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className={`text-xs font-extrabold truncate leading-tight ${
                          isActive ? 'text-[#FAFAFC]' : 'text-[#111318]'
                        }`}>
                          {step.title}
                        </h4>
                        <p className={`text-[10px] truncate leading-tight mt-0.5 ${
                          isActive ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                        }`}>
                          {step.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Flow Connector Arrow between Boxes */}
                  {!isLast && (
                    <div className="shrink-0 flex items-center justify-center px-0.5">
                      <div className={`flex items-center transition-all ${
                        isCompleted 
                          ? 'text-[#15803D]' 
                          : isActive 
                            ? 'text-[#8A651D]' 
                            : 'text-[#D4D4DC]'
                      }`}>
                        <div className={`hidden lg:block w-3 sm:w-4 h-0.5 ${
                          isCompleted ? 'bg-[#15803D]' : isActive ? 'bg-[#181B22]' : 'bg-[#E6E6EA]'
                        }`} />
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
