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
    <div className="space-y-3.5">
      {/* Studio Sub-Navigation Bar in Royal Emerald & Ivory */}
      <div className="emerald-velvet p-3 sm:px-5 sm:py-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#C9A45C]/20 text-[#DFBD74] border border-[#C9A45C]/45">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-base font-bold text-[#F7F3EA] tracking-tight">
              AI Intelligence &amp; Analytics Studio
            </h2>
            <p className="text-[11px] text-[#C9C2B2]">
              Consolidated neural inference, spatial telemetry heatmaps, and empirical validation
            </p>
          </div>
        </div>

        {/* 3-Way Sub-Tab Switcher */}
        <div role="tablist" aria-label="AI Studio views" className="flex items-center bg-[#081611]/70 p-1 rounded-xl border border-[#C9A45C]/30 self-start sm:self-auto overflow-x-auto max-w-full">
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
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#DFBD74] to-[#B89040] text-[#0A1E17] shadow-xs'
                    : 'text-[#D6CEBC] hover:text-[#F7F3EA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Active Studio Sub-View */}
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
  );
}
