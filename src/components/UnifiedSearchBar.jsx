import React, { useState, useRef, useEffect } from 'react';
import { Search, MapPin, Loader2, X, Sparkles, ChevronRight, ChevronDown } from 'lucide-react';
import { searchLocations, getLocationTraffic } from '../services/api';
import { generateLocationTelemetry } from '../services/trafficGenerator';
import { TRAINED_LOCATIONS, ALL_LOCATIONS, filterTrainedLocations, getSubLocations, mergeSearchResults } from '../services/trainedLocations';

export default function UnifiedSearchBar({ 
  currentLocation, 
  onLocationChange,
  placeholder = "Search Bengaluru corridors or any city..." 
}) {
  const [query, setQuery] = useState('');
  const [results, setSearchResults] = useState([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [expandedCorridor, setExpandedCorridor] = useState(null);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
        setExpandedCorridor(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleQueryChange = (val) => {
    setQuery(val);
    setIsDropdownOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!val.trim()) {
      setSearchResults(ALL_LOCATIONS);
      return;
    }

    const instantMatches = filterTrainedLocations(val);
    if (instantMatches.length > 0) {
      setSearchResults(instantMatches);
    }

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      const data = await searchLocations(val.trim());
      setSearchResults(mergeSearchResults(instantMatches, data));
      setIsSearching(false);
    }, 240);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults(ALL_LOCATIONS);
      setIsDropdownOpen(true);
      return;
    }
    const instantMatches = filterTrainedLocations(query);
    setIsSearching(true);
    const data = await searchLocations(query.trim());
    setSearchResults(mergeSearchResults(instantMatches, data));
    setIsDropdownOpen(true);
    setIsSearching(false);
  };

  const handleSelect = async (loc) => {
    setIsDropdownOpen(false);
    setSearchResults([]);
    setQuery('');
    setExpandedCorridor(null);
    setIsSearching(true);
    const rawTraffic = await getLocationTraffic(loc.lat, loc.lon, loc.name, '15m');
    const fullTelemetry = generateLocationTelemetry(loc, rawTraffic);
    setIsSearching(false);
    if (onLocationChange) {
      onLocationChange(fullTelemetry);
    }
  };

  const toggleCorridorExpand = (code, e) => {
    e.stopPropagation();
    setExpandedCorridor(expandedCorridor === code ? null : code);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex flex-col gap-2 bg-white/85 backdrop-blur-xl p-2.5 sm:px-3.5 sm:py-2.5 rounded-2xl border border-[#E8E2D9] shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Active Location Indicator */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#A86032] border border-[#E8E2D9] flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4 text-[#A86032]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 leading-none mb-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64564B]">Active Area</span>
                {currentLocation?.lat && (
                  <span className="text-[10px] font-mono text-[#8C827A]">
                    ({Number(currentLocation.lat).toFixed(3)}, {Number(currentLocation.lon).toFixed(3)})
                  </span>
                )}
              </div>
              <h4 className="text-xs font-extrabold text-[#231E1A] truncate">
                {currentLocation?.name || "Indiranagar, Bengaluru"}
              </h4>
            </div>
          </div>

          {/* Global Search Input Bar */}
          <form onSubmit={handleSearch} className="flex items-center gap-1.5 min-w-[260px] sm:min-w-[330px]">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder={placeholder}
                value={query}
                onFocus={() => {
                  setIsDropdownOpen(true);
                  if (!query.trim()) setSearchResults(ALL_LOCATIONS);
                }}
                onChange={(e) => handleQueryChange(e.target.value)}
                className="w-full bg-[#FAF8F5]/80 hover:bg-white border border-[#E8E2D9] text-[#231E1A] placeholder:text-[#8C827A] text-xs font-medium rounded-xl pl-8 pr-7 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A86032]/20 focus:border-[#A86032] focus:bg-white transition-all backdrop-blur-sm"
              />
              <Search className="w-3.5 h-3.5 text-[#8C827A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              {query && (
                <button
                  type="button"
                  onClick={() => { setQuery(''); setSearchResults(ALL_LOCATIONS); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#231E1A] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-3 py-1.5 rounded-xl bg-[#362E28] hover:bg-[#231E1A] text-white text-xs font-semibold disabled:opacity-50 transition-all flex items-center gap-1 shadow-xs whitespace-nowrap cursor-pointer"
            >
              {isSearching ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Select'}
            </button>
          </form>
        </div>

        {/* Visible Quick-Select Trained Locations Strip with Expandable Sub-locations */}
        <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[#E8E2D9]/60">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64564B] flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3 text-[#A86032]" />
              Trained Nodes ({ALL_LOCATIONS.length}):
            </span>
            {TRAINED_LOCATIONS.map((loc) => {
              const curName = currentLocation?.name?.toLowerCase() || '';
              const isActive =
                curName.includes(loc.shortLabel.toLowerCase()) ||
                (loc.subLocations || []).some((s) => s.name.toLowerCase() === curName);
              const isExpanded = expandedCorridor === loc.code;
              return (
                <div
                  key={loc.code}
                  className={`rounded-lg text-[11px] font-semibold transition-all flex items-center border ${
                    isActive
                      ? 'bg-[#A86032] text-white border-[#A86032] shadow-xs'
                      : isExpanded
                        ? 'bg-white text-[#231E1A] border-[#A86032] ring-1 ring-[#A86032]/20'
                        : 'bg-[#FAF8F5] text-[#231E1A] border-[#E8E2D9] hover:border-[#A86032] hover:bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect(loc)}
                    className="pl-2.5 pr-1 py-1 flex items-center gap-1.5 cursor-pointer text-left"
                  >
                    <span className={`font-mono text-[10px] font-bold ${isActive ? 'text-[#FBECE2]' : 'text-[#A86032]'}`}>
                      {loc.code}
                    </span>
                    <span>{loc.shortLabel}</span>
                  </button>
                  {/* Expand toggle for sub-locations */}
                  <button
                    type="button"
                    onClick={(e) => toggleCorridorExpand(loc.code, e)}
                    className={`pr-2 pl-0.5 py-1 rounded-r-lg transition-all cursor-pointer ${isActive ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-[#8C827A] hover:text-[#A86032] hover:bg-black/5'}`}
                    title={`Show ${loc.shortLabel} sub-locations`}
                    aria-label={`Show ${loc.shortLabel} sub-locations`}
                  >
                    {isExpanded
                      ? <ChevronDown className="w-3 h-3" />
                      : <ChevronRight className="w-3 h-3" />
                    }
                  </button>
                </div>
              );
            })}
          </div>

          {/* Expanded Sub-Locations Row */}
          {expandedCorridor && (
            <div className="flex items-center gap-1 flex-wrap pl-5 pb-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#8C827A] mr-1 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 text-[#A86032]" />
                {TRAINED_LOCATIONS.find(c => c.code === expandedCorridor)?.shortLabel} sub-locations:
              </span>
              {getSubLocations(expandedCorridor).map((sub) => {
                const isActive = currentLocation?.name?.toLowerCase() === sub.name.toLowerCase();
                return (
                  <button
                    key={sub.name}
                    type="button"
                    onClick={() => handleSelect(sub)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#2D6A4F] text-white border-[#2D6A4F]'
                        : 'bg-white text-[#362E28] border-[#E8E2D9] hover:border-[#2D6A4F] hover:bg-[#EAF2EC]'
                    }`}
                    title={sub.landmark}
                  >
                    {sub.shortName}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Autocomplete Dropdown — Grouped by Corridor */}
      {isDropdownOpen && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white/95 backdrop-blur-2xl border border-[#E8E2D9] rounded-2xl shadow-float z-50 max-h-72 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-2 bg-[#FAF8F5] text-[10px] font-bold uppercase tracking-wider text-[#64564B] flex justify-between items-center sticky top-0 z-10 border-b border-[#E8E2D9]">
            <span>{query.trim() ? 'Matching Locations' : 'All Trained Bengaluru Locations'}</span>
            <button type="button" onClick={() => setIsDropdownOpen(false)} className="text-[#8C827A] hover:text-[#231E1A] cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          
          {/* Group results: show corridor headers with sub-locations indented */}
          {query.trim() ? (
            /* Flat filtered results when searching */
            results.map((res, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(res)}
                className="w-full px-3 py-2.5 text-left hover:bg-[#FAF8F5] transition-colors flex items-center justify-between gap-2 cursor-pointer border-b border-[#E8E2D9]/40 last:border-b-0"
              >
                <div className="min-w-0 flex items-center gap-2">
                  {res.isSubLocation && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A86032]/40 shrink-0"></span>
                  )}
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#231E1A] block truncate">{res.name}</span>
                    <span className="text-[10px] text-[#64564B] block truncate">{res.address}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {res.parentCorridor && (
                    <span className="text-[9px] font-medium text-[#8C827A] hidden sm:inline">
                      {res.parentCorridor}
                    </span>
                  )}
                  {res.code && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#EAF2EC] text-[#2D6A4F] border border-[#2D6A4F]/20">
                      {res.code}
                    </span>
                  )}
                </div>
              </button>
            ))
          ) : (
            /* Grouped view: corridors with expandable sub-locations */
            TRAINED_LOCATIONS.map((corridor) => (
              <div key={corridor.code}>
                {/* Corridor Header — clickable to select the main node */}
                <div className="flex items-center border-b border-[#E8E2D9]/40">
                  <button
                    type="button"
                    onClick={() => handleSelect(corridor)}
                    className="flex-1 px-3 py-2.5 text-left hover:bg-[#FAF8F5] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#231E1A] block truncate">{corridor.name}</span>
                      <span className="text-[10px] text-[#64564B] block truncate">{corridor.address}</span>
                    </div>
                    <span className="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#EAF2EC] text-[#2D6A4F] border border-[#2D6A4F]/20">
                      {corridor.code}
                    </span>
                  </button>
                  {/* Expand sub-locations toggle */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleCorridorExpand(corridor.code, e); }}
                    className="px-2 py-2.5 text-[#8C827A] hover:text-[#A86032] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                    title={`Show ${corridor.shortLabel} sub-locations`}
                  >
                    {expandedCorridor === corridor.code
                      ? <ChevronDown className="w-3.5 h-3.5" />
                      : <ChevronRight className="w-3.5 h-3.5" />
                    }
                  </button>
                </div>

                {/* Sub-locations list (indented) */}
                {expandedCorridor === corridor.code && corridor.subLocations && (
                  <div className="bg-[#FAF8F5]/50 border-b border-[#E8E2D9]/40">
                    {getSubLocations(corridor.code).map((sub, j) => (
                      <button
                        key={j}
                        type="button"
                        onClick={() => handleSelect(sub)}
                        className="w-full pl-8 pr-3 py-2 text-left hover:bg-white transition-colors flex items-center justify-between gap-2 cursor-pointer border-b border-[#E8E2D9]/20 last:border-b-0"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#A86032]/50 shrink-0"></span>
                          <div className="min-w-0">
                            <span className="text-[11px] font-semibold text-[#362E28] block truncate">{sub.shortName}</span>
                            <span className="text-[10px] text-[#8C827A] block truncate">{sub.landmark}</span>
                          </div>
                        </div>
                        <span className="text-[9px] font-mono text-[#8C827A] shrink-0">
                          {sub.lat.toFixed(3)}, {sub.lon.toFixed(3)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
