import React, { useState } from 'react';
import { Cpu, BarChart3, Network, Sparkles } from 'lucide-react';
import AiPredictionsSection from './AiPredictionsSection';
import AnalyticsSection from './AnalyticsSection';
import ModelInsightsSection from './ModelInsightsSection';

export default function AiStudioSection({
  activeHorizon,
  setActiveHorizon,
  currentLocation,
  onLocationChange,
  activeSubTab = 'predictions',
  setActiveSubTab
}) {
  const [localSubTab, setLocalSubTab] = useState('predictions');
  const currentSubTab = setActiveSubTab ? activeSubTab : localSubTab;
  const setSubTab = setActiveSubTab || setLocalSubTab;

  const SUB_TABS = [
    {
      id: 'predictions',
      label: 'AI Forecasting & Policies',
      icon: Cpu,
      badge: 'ST-GNN Deep Inference'
    },
    {
      id: 'analytics',
      label: 'Flow Analytics & Heatmap',
      icon: BarChart3,
      badge: 'Diurnal Matrix'
    },
    {
      id: 'insights',
      label: 'Model Evaluation & Verification',
      icon: Network,
      badge: 'PyTorch FP32 CPU'
    }
  ];

  return (
    <div className="w-full">
      {/* Full-Bleed Architectural Studio Hero Band */}
      <section className="w-full uf-hero-band">
        <div className="absolute inset-0 uf-grid-8 pointer-events-none opacity-75" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="uf-ambient-orb -top-24 -left-16 w-[360px] h-[300px] absolute"
          style={{ background: 'radial-gradient(circle, rgb(var(--uf-accent) / 0.24) 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="uf-ambient-orb -bottom-24 right-12 w-[320px] h-[280px] absolute"
          style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, transparent 70%)' }}
        />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-2.5 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/40 shrink-0 shadow-glass-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-uf-eyebrow uppercase text-uf-accent block mb-0.5">
                Stage 03 • Deep Intelligence Studio
              </span>
              <h2 className="text-uf-h1 text-uf-chrome-ink">
                AI Intelligence &amp; Analytics Studio
              </h2>
              <p className="text-uf-caption text-uf-chrome-muted mt-0.5">
                Consolidated neural inference, spatial telemetry heatmaps, and empirical validation
              </p>
            </div>
          </div>

          {/* Layered Glass 3-Way Sub-Tab Switcher */}
          <div role="tablist" aria-label="AI Studio views" className="glass-hero flex items-center p-1.5 gap-1 rounded-2xl self-start lg:self-auto overflow-x-auto max-w-full">
            {SUB_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSubTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-uf-cta text-uf-cta-ink shadow-glass-sm'
                      : 'text-uf-chrome-muted hover:text-uf-chrome-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Aligned 8-Pt Workspace Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {currentSubTab === 'predictions' && (
          <AiPredictionsSection 
            activeHorizon={activeHorizon}
            setActiveHorizon={setActiveHorizon}
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
          />
        )}

        {currentSubTab === 'analytics' && (
          <AnalyticsSection 
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
          />
        )}

        {currentSubTab === 'insights' && (
          <ModelInsightsSection 
            currentLocation={currentLocation}
            onLocationChange={onLocationChange}
          />
        )}
      </div>
    </div>
  );
}
