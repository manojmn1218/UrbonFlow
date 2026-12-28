import React, { useState, useEffect } from 'react';
import { Activity, CloudRain, Sun, Loader2, RefreshCw } from 'lucide-react';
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
    if (status === 'Critical') return 'bg-uf-err-bg/60 text-uf-err-ink border-uf-err-bdr/45';
    if (status === 'Heavy') return 'bg-uf-warn-bg/45 text-uf-accent border-uf-accent/30';
    if (status === 'Moderate') return 'bg-uf-well text-uf-muted border-uf-border';
    return 'bg-uf-ok-bg/45 text-uf-ok-ink border-uf-ok-bdr/45';
  };

  return (
    <div className="luxury-card p-6 rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-uf-border/70">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-uf-accent/15 text-uf-accent border border-uf-accent/30 shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-uf-h3 font-bold text-uf-ink">Citywide 8-Corridor Live Health Matrix</h3>
            <p className="text-uf-caption text-uf-muted">
              Batch ST-GNN +15m forecast across all trained Bengaluru nodes — click any corridor to focus
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-uf-well p-0.5 rounded-xl border border-uf-border">
            <button
              type="button"
              onClick={() => setRainMode(false)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                !rainMode ? 'bg-uf-card text-uf-ink shadow-2xs' : 'text-uf-muted hover:text-uf-ink'
              }`}
            >
              <Sun className="w-3 h-3 text-uf-accent" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => setRainMode(true)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                rainMode ? 'bg-uf-cta text-uf-cta-ink shadow-2xs' : 'text-uf-muted hover:text-uf-ink'
              }`}
            >
              <CloudRain className="w-3 h-3" />
              Rain Stress
            </button>
          </div>
          <button
            type="button"
            onClick={() => loadSnapshot(rainMode)}
            className="p-1.5 rounded-xl bg-uf-well hover:bg-uf-card border border-uf-border text-uf-muted hover:text-uf-ink cursor-pointer transition-colors"
            title="Refresh 8-corridor ST-GNN snapshot"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-uf-muted">
          <Loader2 className="w-4 h-4 animate-spin text-uf-accent" />
          <span>Running batch ST-GNN snapshot across 8 corridors...</span>
        </div>
      ) : rows.length === 0 ? (
        <div className="py-5 text-center text-xs text-uf-muted bg-uf-well rounded-xl border border-dashed border-uf-border">
          Connect the FastAPI backend to load live batch ST-GNN corridor forecasts.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-uf-border/60 text-[11px] font-semibold text-uf-muted">
                <th className="pb-3 pr-4">Corridor</th>
                <th className="pb-3 px-3">Condition</th>
                <th className="pb-3 px-3 text-right">+15m Speed</th>
                <th className="pb-3 px-3 text-right">Load Index</th>
                <th className="pb-3 px-3 text-right hidden sm:table-cell">15m Volume</th>
                <th className="pb-3 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-uf-border/50">
              {rows.map((c) => {
                const isActive = (currentLocation?.name || '').toLowerCase().includes(c.name.toLowerCase());
                return (
                  <tr
                    key={c.code}
                    onClick={() => handleJump(c)}
                    className={`cursor-pointer transition-colors group ${
                      isActive ? 'bg-uf-warn-bg/35' : 'hover:bg-uf-well/55'
                    }`}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-uf-well border border-uf-border text-uf-ink shrink-0">
                          {c.code}
                        </span>
                        <span className="font-bold text-uf-ink truncate">{c.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-block ${getStatusClasses(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-uf-ink">
                      {Number(c.predicted_speed_15m).toFixed(1)} <span className="text-[10px] font-normal text-uf-muted">km/h</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-uf-muted">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-16 bg-uf-elevated rounded-full h-1.5 overflow-hidden hidden md:block">
                          <div
                            className={`h-full rounded-full ${
                              c.congestion_pct >= 70
                                ? 'bg-[#FB7185]'
                                : c.congestion_pct >= 48
                                  ? 'bg-uf-accent'
                                  : 'bg-[#10B981]'
                            }`}
                            style={{ width: `${Math.min(100, c.congestion_pct)}%` }}
                          />
                        </div>
                        <span>{c.congestion_pct}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-uf-muted hidden sm:table-cell">
                      {Math.round(c.predicted_volume_15m)} veh/15m
                    </td>
                    <td className="py-3 pl-3 text-right font-semibold text-uf-accent group-hover:underline">
                      {jumpingCode === c.code ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin inline" />
                      ) : (
                        'Inspect'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
