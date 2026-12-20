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
    <div className="w-full bg-white/80 backdrop-blur-xl border-b border-[#E2DDD2] shadow-2xs z-20 transition-all select-none">
      {/* Top Flowchart Header Bar */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-[#F4F1EA] text-[#35443E] border border-[#E2DDD2]">
            <Workflow className="w-3.5 h-3.5 text-[#7C5C22]" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#121C18]">
            AI Traffic Engineering Pipeline
          </span>
          <span className="text-[10px] text-[#4A5A53] font-mono hidden md:inline">
            • 3-Stage Workflow: City Ingestion ➔ Spatial GIS Routing ➔ AI Intelligence & Analytics
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Step Previous & Next Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
              className="p-1 rounded-lg text-[#4A5A53] hover:text-[#121C18] hover:bg-[#F4F1EA] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              title="Previous Pipeline Stage (←)"
              aria-label="Previous Pipeline Stage"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold text-[#102820] px-1">
              Stage {currentIndex + 1} of 3: {PIPELINE_STEPS[currentIndex]?.title}
            </span>
            <button
              type="button"
              onClick={() => onSelectIndex(Math.min(PIPELINE_STEPS.length - 1, currentIndex + 1))}
              disabled={currentIndex === PIPELINE_STEPS.length - 1}
              className="p-1 rounded-lg text-[#4A5A53] hover:text-[#121C18] hover:bg-[#F4F1EA] disabled:opacity-25 disabled:pointer-events-none transition-all cursor-pointer"
              title="Next Pipeline Stage (→)"
              aria-label="Next Pipeline Stage"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded-lg text-[#4A5A53] hover:text-[#121C18] hover:bg-[#F4F1EA] transition-colors cursor-pointer"
            title={isCollapsed ? "Expand Flowchart" : "Collapse Flowchart"}
            aria-label={isCollapsed ? "Expand Flowchart" : "Collapse Flowchart"}
            aria-expanded={!isCollapsed}
          >
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Visual Pipeline Progress Bar Connecting All Stages */}
      <div className="w-full bg-[#E2DDD2]/60 h-1 relative overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-[#A47E3B] via-[#1C5E44] to-[#102820] transition-all duration-500 ease-out"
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
                        ? 'bg-white text-[#121C18] border-[#A47E3B] shadow-sm ring-2 ring-[#A47E3B]/25 scale-[1.01] backdrop-blur-md' 
                        : isCompleted
                          ? 'bg-[#EFF7F3]/80 hover:bg-[#E4F0EA] border-[#BDD9CC] text-[#144A35] backdrop-blur-md'
                          : 'bg-white/60 hover:bg-white border-[#E2DDD2] text-[#4A5A53] hover:text-[#121C18] hover:border-[#CFC7B6] backdrop-blur-md shadow-2xs'
                      }
                    `}
                  >
                    {/* Top Phase Ribbon */}
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[9px] font-mono font-bold tracking-wider uppercase ${
                        isActive ? 'text-[#7C5C22]' : isCompleted ? 'text-[#1C5E44]' : 'text-[#4A5A53]'
                      }`}>
                        STEP {step.number} • {step.phase}
                      </span>
                    </div>

                    {/* Step Title & Icon */}
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-xl shrink-0 transition-all ${
                        isActive 
                          ? 'bg-[#F8F3E6] text-[#7C5C22] border border-[#E2D4B0]' 
                          : isCompleted 
                            ? 'bg-[#D3E7DD] text-[#1C5E44]' 
                            : 'bg-[#F4F1EA] text-[#4A5A53] group-hover:bg-[#ECE7DC] group-hover:text-[#121C18]'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-black truncate leading-tight text-[#121C18]">
                          {step.title}
                        </h4>
                        <p className={`text-[10px] truncate leading-tight ${
                          isActive ? 'text-[#4A5A53]' : 'text-[#4A5A53]'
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
                          ? 'text-[#1C5E44]' 
                          : isActive 
                            ? 'text-[#7C5C22]' 
                            : 'text-[#CFC7B6]'
                      }`}>
                        <div className={`hidden lg:block w-3 sm:w-4 h-0.5 ${
                          isCompleted ? 'bg-[#1C5E44]' : isActive ? 'bg-[#143A2F]' : 'bg-[#E2DDD2]'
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
