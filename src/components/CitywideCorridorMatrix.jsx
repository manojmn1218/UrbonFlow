import React, { useState, useEffect } from 'react';
import { Activity, CloudRain, Sun, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { getCorridorsSnapshot } from '../services/api';
import { getLocationTraffic } from '../services/api';
import { generateLocationTelemetry } from '../services/trafficGenerator';
import { TRAINED_LOCATIONS } from '../services/trainedLocations';

export default function CitywideCorridorMatrix({ currentLocation, onLocationChange }) {
  const [rainMode, setRainMode] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jumpingCode, setJumpingCode] = useState(null);

  const loadSnapshot = async (isRain) => {
    setLoading(true);
    const data = await getCorridorsSnapshot(isRain ? 0.9 : 0.0, 0.0);
    if (data?.corridors?.length) {
      setRows(data.corridors);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      const data = await getCorridorsSnapshot(rainMode ? 0.9 : 0.0, 0.0);
      if (!active) return;
      if (data?.corridors?.length) {
        setRows(data.corridors);
      }
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [rainMode]);

  const handleJump = async (corridor) => {
    if (!onLocationChange) return;
    setJumpingCode(corridor.code);
    const match = TRAINED_LOCATIONS.find((l) => l.code === corridor.code);
    const target = {
      name: match?.name || `${corridor.name}, Bengaluru`,
      lat: corridor.lat,
      lon: corridor.lon,
      zone: `${corridor.code} Corridor`,
    };
    const raw = await getLocationTraffic(target.lat, target.lon, target.name, '15m');
    onLocationChange(generateLocationTelemetry(target, raw));
    setJumpingCode(null);
  };

  const getStatusClasses = (status) => {
    if (status === 'Critical') return 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]';
    if (status === 'Heavy') return 'bg-[#FAF6EC] text-[#8A651D] border-[#E5D3A3]';
    if (status === 'Moderate') return 'bg-[#F4F4F6] text-[#52525B] border-[#E6E6EA]';
    return 'bg-[#ECFDF5] text-[#166534] border-[#A7F3D0]';
  };

  return (
    <div className="luxury-card p-4 sm:p-5 rounded-2xl border border-[#E6E6EA] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E6E6EA]/70">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[#F4F4F6] border border-[#E6E6EA] text-[#8A651D]">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111318]">Citywide 8-Corridor Live Health Matrix</h3>
            <p className="text-[11px] text-[#52525B]">
              Batch ST-GNN +15m forecast across all trained Bengaluru nodes — click any corridor to focus
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-[#F4F4F6] p-0.5 rounded-xl border border-[#E6E6EA]">
            <button
              type="button"
              onClick={() => setRainMode(false)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                !rainMode ? 'bg-white text-[#111318] shadow-2xs' : 'text-[#52525B] hover:text-[#111318]'
              }`}
            >
              <Sun className="w-3 h-3 text-[#8A651D]" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => setRainMode(true)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                rainMode ? 'bg-[#111318] text-white shadow-2xs' : 'text-[#52525B] hover:text-[#111318]'
              }`}
            >
              <CloudRain className="w-3 h-3" />
              Rain Stress
            </button>
          </div>
          <button
            type="button"
            onClick={() => loadSnapshot(rainMode)}
            className="p-1.5 rounded-xl bg-[#F4F4F6] hover:bg-white border border-[#E6E6EA] text-[#52525B] hover:text-[#111318] cursor-pointer transition-colors"
            title="Refresh 8-corridor ST-GNN snapshot"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#52525B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#8A651D]" />
          <span>Running batch ST-GNN snapshot across 8 corridors...</span>
        </div>
      ) : rows.length === 0 ? (
        <div className="py-5 text-center text-xs text-[#52525B] bg-[#F4F4F6]/70 rounded-xl border border-dashed border-[#E6E6EA]">
          Connect the FastAPI backend to load live batch ST-GNN corridor forecasts.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {rows.map((c) => {
            const isActive = (currentLocation?.name || '').toLowerCase().includes(c.name.toLowerCase());
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => handleJump(c)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-[#FAF6EC] border-[#A47E3B] ring-1 ring-[#A47E3B]/20'
                    : 'bg-[#F4F4F6]/70 border-[#E6E6EA] hover:bg-white hover:border-[#A47E3B]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white border border-[#E6E6EA] text-[#111318]">
                      {c.code}
                    </span>
                    <span className="text-xs font-bold text-[#111318] truncate">{c.name}</span>
                  </div>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${getStatusClasses(c.status)}`}>
                    {c.status}
                  </span>
                </div>

                <div className="flex items-baseline justify-between mt-1.5">
                  <div>
                    <span className="text-lg font-mono font-black text-[#111318]">
                      {Number(c.predicted_speed_15m).toFixed(1)}
                    </span>
                    <span className="text-[10px] font-semibold text-[#52525B] ml-1">km/h</span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#52525B]">
                    {c.congestion_pct}% load
                  </span>
                </div>

                <div className="w-full bg-[#E6E6EA] rounded-full h-1 mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      c.congestion_pct >= 70
                        ? 'bg-[#BE123C]'
                        : c.congestion_pct >= 48
                          ? 'bg-[#181B22]'
                          : 'bg-[#15803D]'
                    }`}
                    style={{ width: `${Math.min(100, c.congestion_pct)}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-[#52525B]">
                  <span className="font-mono">{Math.round(c.predicted_volume_15m)} veh/15m</span>
                  <span className="flex items-center gap-0.5 font-semibold text-[#8A651D] group-hover:translate-x-0.5 transition-transform">
                    {jumpingCode === c.code ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <>
                        Focus <ArrowRight className="w-3 h-3" />
                      </>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
