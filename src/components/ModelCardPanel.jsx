import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Database, Layers, ShieldAlert, CheckCircle2 } from 'lucide-react';

const FEATURE_GROUPS = [
  { name: 'Traffic State (4)', detail: 'volume_15m, speed_kmph, lag-1/lag-2 rolling differences, speed-to-free-flow ratio' },
  { name: 'Cyclical Time (6)', detail: 'sin/cos encodings for hour-of-day, day-of-week, and weekend/peak indicator flags' },
  { name: 'Spatial Node Encoding (8)', detail: 'One-hot corridor embeddings across HEB, IND, KOR, WHI, BEL, HSR, JAY, KRP' },
  { name: 'Exogenous Conditions (2)', detail: 'weather_sev (0.0 Clear → 1.0 Heavy Rain) and incident_flag (0/1 disruption)' },
  { name: 'Graph Context (6)', detail: 'Distance-weighted neighbor speed/volume aggregates via Gaussian Haversine adjacency' },
];

export default function ModelCardPanel({ backendReport }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl rounded-2xl border border-[#E8E2D9] shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#FAF8F5]/70 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#FAF8F5] border border-[#E8E2D9] text-[#A86032]">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#231E1A]">ST-GNN Model Card & Feature Dictionary</h3>
            <p className="text-[11px] text-[#5C5047]">
              Documentation of architecture, 26 input features, chronological split, baselines, and known limitations
            </p>
          </div>
        </div>
        <span className="text-[#5C5047] flex items-center gap-1 text-xs font-semibold shrink-0">
          {open ? 'Hide' : 'Inspect'}
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#E8E2D9]/60 space-y-3 text-xs text-[#231E1A]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D9]">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5C5047] mb-1">
                <Layers className="w-3.5 h-3.5 text-[#A86032]" />
                Architecture
              </span>
              <p className="font-semibold">Spatial Diffusion GCN + 2-Layer GRU</p>
              <p className="text-[11px] text-[#5C5047] mt-0.5">
                {backendReport?.architecture?.num_nodes || 8} nodes • {backendReport?.architecture?.seq_len || 6}-step sequence • {backendReport?.architecture?.parameters ? `${backendReport.architecture.parameters.toLocaleString()} params` : '85.5k params'} • Joint speed &amp; volume regression head.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D9]">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5C5047] mb-1">
                <Database className="w-3.5 h-3.5 text-[#2D6A4F]" />
                Evaluation Protocol
              </span>
              <p className="font-semibold">Chronological 70 / 15 / 15 Split</p>
              <p className="text-[11px] text-[#5C5047] mt-0.5">
                {backendReport?.dataset?.total_rows?.toLocaleString() || '17,536'} observations across 8 corridors; strict time-ordered holdout prevents future data leakage.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E2D9]">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5C5047] mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-[#8E4F28]" />
                Limitations &amp; Scope
              </span>
              <p className="font-semibold">Bengaluru Urban Core Only</p>
              <p className="text-[11px] text-[#5C5047] mt-0.5">
                Training dataset includes synthetic 15-min corridor telemetry; intercity trips &gt; 80 km fall back to OSRM routing without ST-GNN speed badges.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E8E2D9] overflow-hidden">
            <div className="px-3 py-2 bg-[#FAF8F5] border-b border-[#E8E2D9] text-[10px] font-bold uppercase tracking-wider text-[#5C5047]">
              Input Feature Groups ({backendReport?.architecture?.num_features || 26} total features per node per step)
            </div>
            <div className="divide-y divide-[#E8E2D9]/60">
              {FEATURE_GROUPS.map((g) => (
                <div key={g.name} className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="font-bold text-[#231E1A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" />
                    {g.name}
                  </span>
                  <span className="text-[11px] text-[#5C5047] sm:text-right">{g.detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
