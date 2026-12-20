import React, { useState, useEffect } from 'react';
import { GitCompareArrows, ArrowLeftRight, Loader2, CloudRain, Sun } from 'lucide-react';
import { getCorridorsSnapshot } from '../services/api';
import { TRAINED_LOCATIONS } from '../services/trainedLocations';

export default function CorridorComparisonLab() {
  const [codeA, setCodeA] = useState('IND');
  const [codeB, setCodeB] = useState('BEL');
  const [rainStress, setRainStress] = useState(false);
  const [snapshot, setSnapshot] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const data = await getCorridorsSnapshot(rainStress ? 0.9 : 0.0, 0.0);
      if (active && data?.corridors?.length) {
        setSnapshot(data.corridors);
      }
      if (active) setLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [rainStress]);

  const byCode = Object.fromEntries(snapshot.map((c) => [c.code, c]));
  const a = byCode[codeA];
  const b = byCode[codeB];

  const handleSwap = () => {
    setCodeA(codeB);
    setCodeB(codeA);
  };

  const renderMetricRow = (label, valA, valB, unit, higherIsBetter = true) => {
    const numA = Number(valA ?? 0);
    const numB = Number(valB ?? 0);
    const maxVal = Math.max(numA, numB, 1);
    const winnerA = higherIsBetter ? numA > numB : numA < numB;
    const winnerB = higherIsBetter ? numB > numA : numB < numA;
    return (
      <div className="p-2.5 rounded-xl bg-[#FAF8F5]/70 border border-[#E8E2D9]/80 space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className={`font-mono font-bold ${winnerA ? 'text-[#1E5631]' : 'text-[#231E1A]'}`}>
            {numA.toFixed(unit === 'veh' ? 0 : 1)} {unit}
          </span>
          <span className="font-semibold text-[#5C5047] uppercase tracking-wider text-[10px]">
            {label}
          </span>
          <span className={`font-mono font-bold ${winnerB ? 'text-[#1E5631]' : 'text-[#231E1A]'}`}>
            {numB.toFixed(unit === 'veh' ? 0 : 1)} {unit}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-2 rounded-full bg-[#E8E2D9] overflow-hidden flex justify-end">
            <div
              className={`h-full rounded-full transition-all duration-300 ${winnerA ? 'bg-[#2D6A4F]' : 'bg-[#A86032]'}`}
              style={{ width: `${Math.min(100, (numA / maxVal) * 100)}%` }}
            />
          </div>
          <div className="h-2 rounded-full bg-[#E8E2D9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${winnerB ? 'bg-[#2D6A4F]' : 'bg-[#64564B]'}`}
              style={{ width: `${Math.min(100, (numB / maxVal) * 100)}%` }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#FFFFFF]/90 backdrop-blur-2xl p-4 sm:p-5 rounded-2xl border border-[#E8E2D9] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E8E2D9]/60">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#362E28] text-white">
            <GitCompareArrows className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#231E1A]">Side-by-Side Corridor Comparison Lab</h3>
            <p className="text-[11px] text-[#5C5047]">
              Compare ST-GNN speed, congestion, volume, and free-flow headroom between any two Bengaluru corridors
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#FAF8F5] p-0.5 rounded-xl border border-[#E8E2D9]">
          <button
            type="button"
            onClick={() => setRainStress(false)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
              !rainStress ? 'bg-white text-[#231E1A] shadow-2xs' : 'text-[#5C5047]'
            }`}
          >
            <Sun className="w-3 h-3 text-[#A86032]" />
            Clear
          </button>
          <button
            type="button"
            onClick={() => setRainStress(true)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
              rainStress ? 'bg-[#362E28] text-white shadow-2xs' : 'text-[#5C5047]'
            }`}
          >
            <CloudRain className="w-3 h-3" />
            Rain
          </button>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 mb-3">
        <div>
          <label htmlFor="cmp-a" className="block text-[10px] font-bold uppercase tracking-wider text-[#5C5047] mb-1">
            Corridor A
          </label>
          <select
            id="cmp-a"
            value={codeA}
            onChange={(e) => setCodeA(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E8E2D9] text-xs font-bold text-[#231E1A] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#A86032]/30"
          >
            {TRAINED_LOCATIONS.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.shortLabel} ({loc.code})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          className="mt-4 sm:mt-5 p-2 rounded-xl bg-white border border-[#E8E2D9] hover:border-[#A86032] text-[#A86032] cursor-pointer transition-colors self-center"
          title="Swap Corridor A and B"
          aria-label="Swap Corridor A and B"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div>
          <label htmlFor="cmp-b" className="block text-[10px] font-bold uppercase tracking-wider text-[#5C5047] mb-1">
            Corridor B
          </label>
          <select
            id="cmp-b"
            value={codeB}
            onChange={(e) => setCodeB(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E8E2D9] text-xs font-bold text-[#231E1A] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#A86032]/30"
          >
            {TRAINED_LOCATIONS.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.shortLabel} ({loc.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && (!a || !b) ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#5C5047]">
          <Loader2 className="w-4 h-4 animate-spin text-[#A86032]" />
          <span>Loading live ST-GNN corridor metrics...</span>
        </div>
      ) : !a || !b ? (
        <div className="py-5 text-center text-xs text-[#5C5047] bg-[#FAF8F5]/70 rounded-xl border border-dashed border-[#E8E2D9]">
          Connect the FastAPI backend to compare live ST-GNN forecasts across corridors.
        </div>
      ) : (
        <div className="space-y-2">
          {renderMetricRow('Predicted Speed (+15m)', a.predicted_speed_15m, b.predicted_speed_15m, 'km/h', true)}
          {renderMetricRow('Congestion Load', a.congestion_pct, b.congestion_pct, '%', false)}
          {renderMetricRow('15m Vehicle Volume', a.predicted_volume_15m, b.predicted_volume_15m, 'veh', false)}
          {renderMetricRow('Free-Flow Design Speed', a.free_flow_speed, b.free_flow_speed, 'km/h', true)}
          {renderMetricRow('Forecast Speed (+60m)', a.all_horizons?.['60m']?.speed ?? a.predicted_speed_15m, b.all_horizons?.['60m']?.speed ?? b.predicted_speed_15m, 'km/h', true)}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5047] border-t border-[#E8E2D9]/60">
            <span>
              Faster corridor: <strong className="text-[#1E5631]">{a.predicted_speed_15m >= b.predicted_speed_15m ? `${a.name} (${a.code})` : `${b.name} (${b.code})`}</strong>
              {' '}by <strong className="font-mono text-[#231E1A]">{Math.abs(a.predicted_speed_15m - b.predicted_speed_15m).toFixed(1)} km/h</strong>
            </span>
            <span className="font-mono text-[10px]">
              Green bar marks favorable value
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
