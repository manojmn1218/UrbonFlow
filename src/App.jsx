import React, { useState, Component, useRef, useEffect, useCallback } from 'react';
import { LayoutDashboard, Map, Cpu, AlertCircle, Layers, Database, Search, Moon, Sun, Contrast } from 'lucide-react';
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
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error, errorInfo);
    }
  }
  render() {
    if (this.state.hasError) {
      const msg = import.meta.env.DEV && this.state.error?.message
        ? this.state.error.message
        : 'A component encountered a temporary issue.';
      return (
        <div className="p-6 bg-red-50 border border-red-200 rounded-3xl m-6 text-red-800">
          <div className="flex items-center gap-2 mb-2 font-bold text-base">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span>UI Render Warning</span>
          </div>
          <p className="text-xs text-red-700 font-mono mb-4">{msg}</p>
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
  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem('urbanflow_theme_v1');
      return ['dark', 'mixed', 'bright'].includes(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [health, setHealth] = useState(null);
  const contentContainerRef = useRef(null);

  // Persist and apply HTML data-theme attribute (dark | mixed | bright)
  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      window.localStorage.setItem('urbanflow_theme_v1', theme);
    } catch {}
  }, [theme]);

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

  // Dynamic atmospheric opacity & filter calibration adapting to dark, mixed & bright themes
  const isLightBackdrop = theme !== 'dark';
  const bgConfigs = {
    subtle: {
      opacity: 0.08,
      filter: isLightBackdrop ? 'brightness(1.06) contrast(0.95) saturate(0.8)' : 'brightness(0.75) contrast(1.1) saturate(0.7)',
      label: 'Subtle',
      scrim: 'bg-gradient-to-b from-uf-canvas/95 via-uf-canvas/90 to-uf-canvas/95',
    },
    standard: {
      opacity: 0.14,
      filter: isLightBackdrop ? 'brightness(1.04) contrast(0.98) saturate(0.9)' : 'brightness(0.8) contrast(1.15) saturate(0.85)',
      label: 'Balanced',
      scrim: 'bg-gradient-to-b from-uf-canvas/90 via-uf-canvas/82 to-uf-canvas/92',
    },
    vivid: {
      opacity: 0.22,
      filter: isLightBackdrop ? 'brightness(1.02) contrast(1.02) saturate(1.0)' : 'brightness(0.85) contrast(1.2) saturate(1.0)',
      label: 'Atmospheric',
      scrim: 'bg-gradient-to-b from-uf-canvas/80 via-uf-canvas/68 to-uf-canvas/88',
    },
  };
  const activeBg = bgConfigs[bgIntensity] || bgConfigs.standard;

  const isBackendOnline = health?.status === 'ok';
  const isSupabaseLive = Boolean(health?.supabase?.connected);

  const THEME_OPTIONS = [
    { id: 'dark', label: 'Dark', icon: Moon, title: 'Midnight Titanium Dark Theme' },
    { id: 'mixed', label: 'Mixed', icon: Contrast, title: 'Hybrid Dark Chrome + Bright Cards' },
    { id: 'bright', label: 'Bright', icon: Sun, title: 'Executive Bright Light Theme' },
  ];

  return (
    <ErrorBoundary>
      <div className="h-screen w-full bg-uf-canvas text-uf-ink font-sans antialiased selection:bg-uf-accent selection:text-uf-cta-ink flex flex-col relative overflow-hidden">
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

          {/* Architectural Gradient Scrim */}
          <div className={`absolute inset-0 ${activeBg.scrim} backdrop-blur-[1px] transition-all duration-700`} />

          {/* Multi-Point Ambient Light Mesh */}
          <div
            className="uf-ambient-orb absolute -top-32 -left-24 w-[480px] h-[480px] transition-opacity duration-700"
            style={{
              opacity: bgIntensity === 'subtle' ? 0.35 : bgIntensity === 'vivid' ? 0.85 : 0.6,
              background:
                theme === 'bright'
                  ? 'radial-gradient(circle, rgba(37, 99, 235, 0.24) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgb(var(--uf-accent) / 0.22) 0%, transparent 70%)',
            }}
          />
          <div
            className="uf-ambient-orb absolute top-1/3 -right-24 w-[440px] h-[440px] transition-opacity duration-700"
            style={{
              opacity: bgIntensity === 'subtle' ? 0.3 : bgIntensity === 'vivid' ? 0.78 : 0.52,
              background:
                theme === 'bright'
                  ? 'radial-gradient(circle, rgba(16, 185, 129, 0.20) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, transparent 70%)',
            }}
          />
          <div
            className="uf-ambient-orb absolute -bottom-32 left-1/3 w-[520px] h-[420px] transition-opacity duration-700"
            style={{
              opacity: bgIntensity === 'subtle' ? 0.25 : bgIntensity === 'vivid' ? 0.72 : 0.45,
              background:
                theme === 'bright'
                  ? 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgb(var(--uf-accent-strong) / 0.22) 0%, transparent 70%)',
            }}
          />
        </div>

        {/* Theme-Aware Brand Header (Midnight Dark in dark/mixed, Luminous Azure in bright) */}
        <header className="uf-header w-full bg-uf-chrome/88 backdrop-blur-xl border-b border-uf-chrome-border z-30 shrink-0 shadow-subtle text-uf-chrome-ink">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-uf-accent/20 via-uf-chrome-well to-emerald-500/15 flex items-center justify-center text-uf-accent shadow-sm border border-uf-accent/40">
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path
                    d="M5 7.5C8.5 7.5 9.5 12 12 12C14.5 12 15.5 16.5 19 16.5"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M5 16.5C8.5 16.5 9.5 12 12 12C14.5 12 15.5 7.5 19 7.5"
                    stroke="currentColor"
                    strokeWidth="2.1"
                  />
                  <circle cx="5" cy="7.5" r="1.25" fill="currentColor" fillOpacity="0.55" />
                  <circle cx="19" cy="16.5" r="1.25" fill="currentColor" fillOpacity="0.55" />
                  <circle cx="5" cy="16.5" r="2" fill="#10B981" />
                  <circle cx="12" cy="12" r="2.15" fill="rgb(var(--uf-chrome))" stroke="currentColor" strokeWidth="1.9" />
                  <circle cx="19" cy="7.5" r="2" fill="currentColor" />
                </svg>
              </div>
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5" aria-hidden="true">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isBackendOnline ? 'bg-emerald-400' : 'bg-uf-accent'
                  }`}
                ></span>
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 border border-uf-chrome ${
                    isBackendOnline ? 'bg-emerald-500' : 'bg-uf-accent'
                  }`}
                ></span>
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 leading-none">
                <span className="font-bold text-uf-chrome-ink text-lg tracking-tight">UrbanFlow</span>
                <span className="text-[9px] font-mono font-extrabold bg-uf-cta text-uf-cta-ink px-1.5 py-0.5 rounded-md tracking-wider shadow-xs">AI</span>
              </div>
              <span className="text-[10px] text-uf-chrome-muted font-medium block truncate mt-0.5 tracking-wider uppercase">
                Metropolitan Traffic Intelligence
              </span>
            </div>
          </div>

          {/* Right Header Controls: Theme Switcher (Dark | Mixed | Bright), Diagnostics, Backdrop, Search */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 3-Way Theme Switcher */}
            <div role="group" aria-label="Color theme mode" className="flex items-center bg-uf-chrome-well p-0.5 rounded-xl border border-uf-chrome-border">
              {THEME_OPTIONS.map((tOpt) => {
                const Icon = tOpt.icon;
                const active = theme === tOpt.id;
                return (
                  <button
                    key={tOpt.id}
                    type="button"
                    onClick={() => setTheme(tOpt.id)}
                    aria-pressed={active}
                    title={tOpt.title}
                    className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-uf-cta text-uf-cta-ink shadow-xs'
                        : 'text-uf-chrome-muted hover:text-uf-chrome-ink'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="hidden sm:inline">{tOpt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Live Backend & Database Status Indicator (click for System Diagnostics) */}
            <button
              type="button"
              onClick={() => setIsDiagnosticsOpen(true)}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                isSupabaseLive
                  ? theme === 'bright'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300 hover:bg-emerald-900/70'
                  : isBackendOnline
                    ? 'bg-uf-chrome-well border-uf-chrome-border text-uf-chrome-ink hover:border-uf-accent/60'
                    : 'bg-uf-chrome-well border-uf-accent/40 text-uf-accent'
              }`}
              title={
                isSupabaseLive
                  ? 'FastAPI ST-GNN backend & Supabase PostgreSQL connected — click for diagnostics'
                  : isBackendOnline
                    ? 'FastAPI ST-GNN backend live (local CSV fallback) — click for diagnostics'
                    : 'Connecting to backend (local fallback telemetry) — click for diagnostics'
              }
            >
              <Database className="w-3.5 h-3.5 shrink-0 text-uf-accent" />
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
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-uf-chrome-well hover:border-uf-accent/50 text-uf-chrome-ink text-xs font-semibold transition-all border border-uf-chrome-border cursor-pointer"
              title={`Cycle background backdrop atmosphere (${activeBg.label})`}
            >
              <Layers className="w-3.5 h-3.5 text-uf-accent shrink-0" />
              <span className="text-[11px] font-bold">{activeBg.label} Backdrop</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-uf-cta hover:opacity-90 text-uf-cta-ink text-xs font-extrabold transition-all shadow-sm cursor-pointer"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline font-mono text-[10px] bg-black/15 px-1.5 py-0.5 rounded font-bold">
                Ctrl K
              </kbd>
            </button>
          </div>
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
              className={`w-full box-border ${
                currentWindowIndex === 1
                  ? 'max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 h-full flex-1 flex flex-col min-h-0'
                  : 'pb-12'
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
