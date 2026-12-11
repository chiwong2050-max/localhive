'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, Search, Navigation, ChevronRight, ListTree, X } from 'lucide-react';

type Place = {
  id: number;
  suburb: string;
  postcode: string;
  state_region: string;
  country: string;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

/**
 * Suburb/postcode picker used everywhere.
 * - Type a suburb or postcode and pick from the list (suggestions as you type)
 * - "Near me" button uses device location once, with a friendly fallback to typing
 * - Hierarchical browse: country → state/region → town
 * Never stores or shows exact coordinates of people.
 */
export function PlacePicker({
  value,
  onChange,
  placeholder = 'Type a city, neighbourhood or postcode (e.g. London, Austin, Melbourne)',
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
}) {
  const [query, setQuery] = useState(value);
  const [options, setOptions] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [countries, setCountries] = useState<{ country: string; places: number }[]>([]);
  const [regions, setRegions] = useState<{ state_region: string; places: number }[]>([]);
  const [towns, setTowns] = useState<Place[]>([]);
  const [browseCountry, setBrowseCountry] = useState('');
  const [browseRegion, setBrowseRegion] = useState('');
  const [nearMeState, setNearMeState] = useState<'idle' | 'locating' | 'denied' | 'error'>('idle');

  useEffect(() => setQuery(value), [value]);

  // Suggestions as the visitor types
  useEffect(() => {
    if (browsing || query.length < 2) {
      setOptions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(query)}`);
        if (res.ok) setOptions(await res.json());
      } catch {
        /* ignore */
      }
    }, 200);
    return () => clearTimeout(t);
  }, [query, browsing]);

  // Hierarchical browse data
  useEffect(() => {
    if (!browsing) return;
    (async () => {
      try {
        if (!browseCountry) {
          const res = await fetch('/api/places?mode=countries');
          if (res.ok) setCountries(await res.json());
        } else if (!browseRegion) {
          const res = await fetch(
            `/api/places?mode=regions&country=${encodeURIComponent(browseCountry)}`
          );
          if (res.ok) setRegions(await res.json());
        } else {
          const res = await fetch(
            `/api/places?mode=towns&country=${encodeURIComponent(browseCountry)}&region=${encodeURIComponent(browseRegion)}`
          );
          if (res.ok) setTowns(await res.json());
        }
      } catch {
        /* ignore */
      }
    })();
  }, [browsing, browseCountry, browseRegion]);

  const pick = (p: Place) => {
    const label = `${p.suburb} ${p.postcode}`;
    setQuery(label);
    onChange(label);
    setOpen(false);
    setBrowsing(false);
    setNearMeState('idle');
  };

  const nearMe = () => {
    if (!('geolocation' in navigator)) {
      setNearMeState('error');
      return;
    }
    setNearMeState('locating');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `/api/places?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`
          );
          if (res.ok) {
            const rows: Place[] = await res.json();
            if (rows[0]) {
              pick(rows[0]);
              return;
            }
          }
          setNearMeState('error');
        } catch {
          setNearMeState('error');
        }
      },
      () => setNearMeState('denied'),
      { timeout: 8000 }
    );
  };

  const resetBrowse = () => {
    setBrowsing(false);
    setBrowseCountry('');
    setBrowseRegion('');
    setTowns([]);
    setRegions([]);
  };

  return (
    <div className="relative">
      {label && <label className="mb-1 block text-sm font-semibold text-gray-700">{label}</label>}
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            onChange(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base"
        />
        <button
          type="button"
          onClick={nearMe}
          title="Use my location to find my suburb"
          className="flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#0F6B5C] px-3 py-2 text-sm font-bold text-[#0F6B5C]"
        >
          <Navigation size={15} /> Near me
        </button>
        <button
          type="button"
          onClick={() => (browsing ? resetBrowse() : setOpen(false))}
          title="Browse by country, region and town"
          className="flex shrink-0 items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700"
        >
          {browsing ? <X size={15} /> : <ListTree size={15} />} Browse
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        Type a suburb or postcode and pick from the list. &ldquo;Near me&rdquo; is the fast option
        if you allow location — if not, just type instead.
      </p>

      {nearMeState === 'locating' && (
        <p className="mt-1 text-sm text-[#0F6B5C]">Finding your suburb…</p>
      )}
      {nearMeState === 'denied' && (
        <p className="mt-1 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
          No worries — location was not shared. Just type your suburb or postcode above and pick
          from the list.
        </p>
      )}
      {nearMeState === 'error' && (
        <p className="mt-1 rounded-lg bg-[#fffaf0] p-2 text-sm text-gray-700">
          We could not work out your area. Please type your suburb or postcode above instead.
        </p>
      )}

      {open && !browsing && options.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
          {options.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => pick(p)}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-[#F7B32B]/15"
              >
                {p.suburb} {p.postcode}{' '}
                <span className="text-gray-400">
                  {p.state_region}, {p.country}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {browsing && (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
          {!browseCountry && (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                Choose a country
              </p>
              <ul className="flex flex-col">
                {countries.map((c) => (
                  <li key={c.country}>
                    <button
                      type="button"
                      onClick={() => setBrowseCountry(c.country)}
                      className="flex w-full items-center justify-between px-2 py-2 text-left text-sm hover:bg-[#F7B32B]/15"
                    >
                      <span className="font-semibold">{c.country}</span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        {c.places} areas <ChevronRight size={14} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {browseCountry && !browseRegion && (
            <>
              <button
                type="button"
                onClick={() => setBrowseCountry('')}
                className="mb-2 text-xs font-semibold text-[#0F6B5C] underline"
              >
                ← All countries
              </button>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                Choose a state or region in {browseCountry}
              </p>
              <ul className="flex flex-col">
                {regions.map((r) => (
                  <li key={r.state_region}>
                    <button
                      type="button"
                      onClick={() => setBrowseRegion(r.state_region)}
                      className="flex w-full items-center justify-between px-2 py-2 text-left text-sm hover:bg-[#F7B32B]/15"
                    >
                      <span className="font-semibold">{r.state_region}</span>
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        {r.places} areas <ChevronRight size={14} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {browseCountry && browseRegion && (
            <>
              <button
                type="button"
                onClick={() => setBrowseRegion('')}
                className="mb-2 text-xs font-semibold text-[#0F6B5C] underline"
              >
                ← All regions in {browseCountry}
              </button>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                Choose a town or suburb
              </p>
              <ul className="max-h-56 overflow-auto">
                {towns.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => pick(t)}
                      className="block w-full px-2 py-2 text-left text-sm hover:bg-[#F7B32B]/15"
                    >
                      <span className="font-semibold">
                        {t.suburb} {t.postcode}
                      </span>{' '}
                      <span className="text-xs text-gray-400">
                        {t.state_region}, {t.country}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Voice search: fills the spoken words into the box only. Never runs the search itself. */
export function VoiceButton({ onText }: { onText: (t: string) => void }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!w.SpeechRecognition && !w.webkitSpeechRecognition) setSupported(false);
  }, []);

  const start = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    recRef.current = rec;
    rec.lang = 'en-AU';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? '';
      onText(text);
    };
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={start}
      title="Voice search — fills the words into the box"
      className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold ${listening ? 'border-red-400 bg-red-50 text-red-600' : 'border-gray-300 text-gray-700'}`}
    >
      <Mic size={16} /> {listening ? 'Listening…' : 'Voice'}
    </button>
  );
}

/** Search box with a clearly visible Search button. */
export function SearchBar({
  onSearch,
  placeholder,
  children,
}: {
  onSearch: () => void;
  placeholder: string;
  children?: React.ReactNode;
}) {
  const [q, setQ] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <div className="flex flex-1 gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base"
        />
        <VoiceButton onText={(t) => setQ(t)} />
      </div>
      {children}
      <button
        type="submit"
        className="flex items-center justify-center gap-1 rounded-lg bg-[#F7B32B] px-5 py-2 font-bold text-[#3a2c00]"
      >
        <Search size={16} /> Search
      </button>
    </form>
  );
}
