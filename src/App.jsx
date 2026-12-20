import React, { useState, Component, useRef, useEffect, useCallback } from 'react';
import { LayoutDashboard, Map, Cpu, AlertCircle, Layers, Database, Search } from 'lucide-react';
import OverviewCommandDeck from './components/OverviewCommandDeck';
import TrafficMap2D from './components/TrafficMap2D';
import AiStudioSection from './components/AiStudioSection';
import PipelineFlowchartNav from './components/PipelineFlowchartNav';
import CommandPaletteModal from './components/CommandPaletteModal';
import SystemDiagnosticsModal from './components/SystemDiagnosticsModal';
import { getLocationTraffic, getHealthStatus } from './services/api';
import { generateLocationTelemetry } from './services/trafficGenerator';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-red-50 border border-red-200 rounded-3xl m-6 text-red-800">
          <div className="flex items-center gap-2 mb-2 font-bold text-base">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span>UI Render Warning</span>
          </div>
          <p className="text-xs text-red-700 font-mono mb-4">{this.state.error?.message || 'Unknown error'}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            Retry Render
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [currentWindowIndex, setCurrentWindowIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('forward');
  const [activeHorizon, setActiveHorizon] = useState('15m');
  const [aiStudioSubTab, setAiStudioSubTab] = useState('predictions');
  const [activeLocation, setActiveLocation] = useState(() =>
    generateLocationTelemetry({
      name: 'Indiranagar, Bengaluru',
      lat: 12.9784,
      lon: 77.6408,
      zone: 'IND Corridor',
    })
  );
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);
  const [bgIntensity, setBgIntensity] = useState('standard');
  const [health, setHealth] = useState(null);
  const contentContainerRef = useRef(null);

  // Hydrate initial Bengaluru Indiranagar corridor and check backend/Supabase health on mount
  useEffect(() => {
    let mounted = true;
    const defaultLoc = {
      name: 'Indiranagar, Bengaluru',
      lat: 12.9784,
      lon: 77.6408,
      zone: 'IND Corridor',
    };

    getHealthStatus().then((h) => {
      if (mounted) setHealth(h);
    });

    getLocationTraffic(defaultLoc.lat, defaultLoc.lon, defaultLoc.name, '15m').then((raw) => {
      if (mounted && raw && raw.current_speed !== undefined) {
        setActiveLocation(generateLocationTelemetry(defaultLoc, raw));
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectTab = useCallback(
    (newIndex) => {
      if (newIndex === currentWindowIndex) return;
      setSlideDirection(newIndex > currentWindowIndex ? 'forward' : 'backward');
      setCurrentWindowIndex(newIndex);
      if (contentContainerRef.current) {
        contentContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentWindowIndex]
  );

  const windows = [
    {
      id: 'overview',
      label: 'Overview Deck',
      icon: LayoutDashboard,
      component: (
        <OverviewCommandDeck
          activeHorizon={activeHorizon}
          setActiveHorizon={setActiveHorizon}
          currentLocation={activeLocation}
          onLocationChange={setActiveLocation}
          onSwitchView={(mode) => {
            if (mode === 'traffic_map' || mode === '3d_studio' || mode === '3d_twin') {
              handleSelectTab(1);
            } else if (['predictions', 'analytics', 'insights'].includes(mode)) {
              setAiStudioSubTab(mode);
              handleSelectTab(2);
            } else {
              handleSelectTab(0);
            }
          }}
        />
      ),
    },
    {
      id: 'traffic_map',
      label: 'Live GIS Map',
      icon: Map,
      component: (
        <div className="w-full h-full flex-1 min-h-0 flex flex-col">
          <TrafficMap2D
            currentLocation={activeLocation}
            onLocationChange={setActiveLocation}
            isVisible={currentWindowIndex === 1}
          />
        </div>
      ),
    },
    {
      id: 'ai_studio',
      label: 'AI Studio & Analytics',
      icon: Cpu,
      component: (
        <AiStudioSection
          activeHorizon={activeHorizon}
          setActiveHorizon={setActiveHorizon}
          currentLocation={activeLocation}
          onLocationChange={setActiveLocation}
          activeSubTab={aiStudioSubTab}
          setActiveSubTab={setAiStudioSubTab}
        />
      ),
    },
  ];

  // Keyboard Ctrl+K / Cmd+K for Command Palette + Left/Right arrow & number shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowLeft') handleSelectTab(Math.max(0, currentWindowIndex - 1));
      if (e.key === 'ArrowRight') handleSelectTab(Math.min(windows.length - 1, currentWindowIndex + 1));
      if (e.key >= '1' && e.key <= '3') {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < windows.length) handleSelectTab(idx);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentWindowIndex, windows.length, handleSelectTab]);

  // Dynamic atmospheric opacity & filter calibration in Royal Emerald & Warm Ivory
  const bgConfigs = {
    subtle: {
      opacity: 0.08,
      filter: 'brightness(1.05) contrast(0.95) saturate(0.8)',
      label: 'Subtle',
      scrim: 'bg-gradient-to-b from-[#F8F6F1]/95 via-[#F8F6F1]/90 to-[#ECE7DC]/95',
    },
    standard: {
      opacity: 0.14,
      filter: 'brightness(1.04) contrast(0.98) saturate(0.9)',
      label: 'Balanced',
      scrim: 'bg-gradient-to-b from-[#F8F6F1]/90 via-[#F8F6F1]/80 to-[#ECE7DC]/90',
    },
    vivid: {
      opacity: 0.22,
      filter: 'brightness(1.02) contrast(1.02) saturate(1.0)',
      label: 'Atmospheric',
      scrim: 'bg-gradient-to-b from-[#F8F6F1]/80 via-[#F8F6F1]/65 to-[#ECE7DC]/85',
    },
  };
  const activeBg = bgConfigs[bgIntensity] || bgConfigs.standard;

  const isBackendOnline = health?.status === 'ok';
  const isSupabaseLive = Boolean(health?.supabase?.connected);

  return (
    <ErrorBoundary>
      <div className="h-screen w-full bg-[#F2ECE0] text-[#101C17] font-sans antialiased selection:bg-[#102820] selection:text-[#F7F3EA] flex flex-col relative overflow-hidden">
        {/* Ambient Smart City Infrastructure Background Layer */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none canvas-dots">
          <picture>
            <source srcSet="/images/traffic-bg.webp" type="image/webp" />
            <img
              src="/images/traffic-bg.jpg"
              alt="UrbanFlow Smart City Digital Twin Backdrop"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02] transition-all duration-700 ease-out"
              style={{
                filter: activeBg.filter,
                opacity: activeBg.opacity,
              }}
            />
          </picture>

          {/* Architectural Gradient Scrim in Warm Alabaster Parchment */}
          <div className={`absolute inset-0 ${activeBg.scrim} backdrop-blur-[1px] transition-all duration-700`} />

          {/* Subtle Ambient Radial Lighting (Antique Brass & British Racing Green) */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#C9A45C]/12 via-transparent to-[#0A1E17]/10 pointer-events-none" />
        </div>

        {/* Luxury Royal Emerald Velvet Brand Header */}
        <header className="w-full bg-gradient-to-r from-[#0A1E17] via-[#102820] to-[#15362B] border-b border-[#C9A45C]/40 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 z-30 shrink-0 shadow-[0_8px_24px_-8px_rgba(10,30,23,0.45)] text-[#F7F3EA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#081611] via-[#143A2F] to-[#1E5242] flex items-center justify-center text-[#DFBD74] shadow-md ring-1 ring-[#C9A45C]/65">
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                  <path d="M2 12h20" />
                  <circle cx="12" cy="12" r="2.6" fill="#DFBD74" stroke="#DFBD74" />
                </svg>
              </div>
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5" aria-hidden="true">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isBackendOnline ? 'bg-emerald-400' : 'bg-[#DFBD74]'
                  }`}
                ></span>
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 border border-[#0A1E17] ${
                    isBackendOnline ? 'bg-emerald-400' : 'bg-[#C9A45C]'
                  }`}
                ></span>
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 leading-none">
                <span className="font-serif font-bold text-[#F7F3EA] text-lg tracking-wide">UrbanFlow</span>
                <span className="text-[9px] font-mono font-extrabold bg-gradient-to-r from-[#DFBD74] to-[#B89040] text-[#0A1E17] px-1.5 py-0.5 rounded-md tracking-wider shadow-xs">AI</span>
              </div>
              <span className="text-[10px] text-[#C9C2B2] font-medium block truncate mt-0.5 tracking-wider uppercase">
                Metropolitan Traffic Intelligence
              </span>
            </div>
          </div>

          {/* Right Header Navigation & Status */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Live Backend & Database Status Indicator (click for System Diagnostics) */}
            <button
              type="button"
              onClick={() => setIsDiagnosticsOpen(true)}
              className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                isSupabaseLive
                  ? 'bg-[#174636]/90 border-[#58B98D]/50 text-[#D7F5E6] hover:bg-[#1C5542]'
                  : isBackendOnline
                    ? 'bg-[#14352A]/90 border-[#C9A45C]/45 text-[#F7F3EA] hover:border-[#DFBD74]'
                    : 'bg-[#2A2418]/90 border-[#C9A45C]/50 text-[#DFBD74] hover:bg-[#362E1F]'
              }`}
              title={
                isSupabaseLive
                  ? 'FastAPI ST-GNN backend & Supabase PostgreSQL connected — click for diagnostics'
                  : isBackendOnline
                    ? 'FastAPI ST-GNN backend live (local CSV fallback) — click for diagnostics'
                    : 'Connecting to backend (local fallback telemetry) — click for diagnostics'
              }
            >
              <Database className="w-3.5 h-3.5 shrink-0 text-[#DFBD74]" />
              <span>{isSupabaseLive ? 'Supabase Live' : isBackendOnline ? 'ST-GNN Live' : 'Local Mode'}</span>
            </button>

            {/* Ambient Backdrop Atmosphere Controller */}
            <button
              type="button"
              onClick={() =>
                setBgIntensity((prev) =>
                  prev === 'standard' ? 'vivid' : prev === 'vivid' ? 'subtle' : 'standard'
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[#F7F3EA] text-xs font-semibold transition-all border border-[#C9A45C]/30 hover:border-[#DFBD74]/60 cursor-pointer backdrop-blur-sm"
              title={`Cycle background backdrop atmosphere (${activeBg.label})`}
            >
              <Layers className="w-3.5 h-3.5 text-[#DFBD74] shrink-0" />
              <span className="text-[11px] font-bold hidden sm:inline">{activeBg.label} Backdrop</span>
              <span className="text-[11px] font-bold sm:hidden">{activeBg.label}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#DFBD74] to-[#B89040] hover:from-[#EAD092] hover:to-[#C9A45C] text-[#0A1E17] text-xs font-bold transition-all border border-[#EAD092]/50 shadow-sm cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 sm:hidden" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline font-mono text-[9px] bg-[#0A1E17]/15 px-1.5 py-0.5 rounded border border-[#0A1E17]/20 text-[#0A1E17] font-bold">
                Ctrl K
              </kbd>
            </button>
          </div>
        </header>

        {/* Interactive AI Traffic Engineering Pipeline Flowchart Bar */}
        <PipelineFlowchartNav currentIndex={currentWindowIndex} onSelectIndex={handleSelectTab} />

        {/* Fluid, Hardware-Accelerated Directional Tab Flow Container */}
        <div className="flex-1 w-full h-full overflow-hidden relative flex flex-col min-h-0">
          <div
            ref={contentContainerRef}
            className={`flex-1 w-full h-full relative ${
              currentWindowIndex === 1 ? 'overflow-hidden flex flex-col' : 'overflow-y-auto overflow-x-hidden'
            }`}
          >
            <div
              className={`max-w-[1520px] mx-auto px-3 sm:px-6 lg:px-8 w-full box-border ${
                currentWindowIndex === 1 ? 'h-full flex-1 flex flex-col pt-2 pb-2 min-h-0' : 'pt-4 pb-10'
              }`}
            >
              {windows.map((win, idx) => {
                const isActive = currentWindowIndex === idx;
                return (
                  <div
                    key={win.id}
                    style={{ display: isActive ? (currentWindowIndex === 1 ? 'flex' : 'block') : 'none' }}
                    className={`${
                      currentWindowIndex === 1 ? 'h-full flex-1 flex flex-col min-h-0 w-full' : 'w-full'
                    } ${isActive ? (slideDirection === 'forward' ? 'tab-flow-forward' : 'tab-flow-backward') : ''}`}
                  >
                    <ErrorBoundary>{win.component}</ErrorBoundary>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <CommandPaletteModal
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          onSelectTab={(tabId) => {
            if (tabId === 'overview') handleSelectTab(0);
            else if (tabId === 'traffic_map' || tabId === '3d_studio') handleSelectTab(1);
            else if (['predictions', 'analytics', 'insights', 'ai_studio'].includes(tabId)) {
              if (['predictions', 'analytics', 'insights'].includes(tabId)) setAiStudioSubTab(tabId);
              handleSelectTab(2);
            }
          }}
          onLocationChange={setActiveLocation}
        />

        <SystemDiagnosticsModal
          isOpen={isDiagnosticsOpen}
          onClose={() => setIsDiagnosticsOpen(false)}
          initialHealth={health}
        />
      </div>
    </ErrorBoundary>
  );
}
