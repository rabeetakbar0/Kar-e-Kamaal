import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  LocateFixed,
  Loader2,
  RotateCcw,
  Share2,
  Check,
  X,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { SpotCard, type RankedSpot } from './components/SpotCard';
import { loadDriveConfig } from './config/spots';
import {
  calculateBearingDeg,
  calculateDistanceKm,
  formatCoords,
  type Coordinates,
} from './utils/geo';

type LocationStatus = 'idle' | 'locating' | 'found' | 'error';

export default function App() {
  const config = useMemo(() => loadDriveConfig(), []);

  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [appShared, setAppShared] = useState(false);

  const locateUser = useCallback((silentIfUnavailable = false) => {
    if (!('geolocation' in navigator)) {
      if (!silentIfUnavailable) {
        setStatus('error');
        setErrorMessage('Location access is not supported in this browser. Pick a collection point directly below.');
      }
      return;
    }

    setStatus('locating');
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserCoords(coords);
        setStatus('found');

        if (window.innerWidth < 1024) {
          window.setTimeout(() => {
            document.getElementById('nearest-spot')?.scrollIntoView({
              behavior: 'smooth',
              block: 'nearest',
            });
          }, 120);
        }
      },
      (err) => {
        if (silentIfUnavailable) {
          setStatus('idle');
          return;
        }
        setStatus('error');
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setErrorMessage(
              'Location permission was blocked. Allow location access in your browser settings or pick a collection point directly below.'
            );
            break;
          case err.POSITION_UNAVAILABLE:
            setErrorMessage(
              'Could not determine your position right now. Try moving outdoors or pick a collection point directly.'
            );
            break;
          case err.TIMEOUT:
            setErrorMessage(
              'Location request timed out. Please try again or pick a collection point directly.'
            );
            break;
          default:
            setErrorMessage('Unable to access your location. You can open any collection point below directly.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, []);

  // Automatically resolve if permission was already granted on a prior visit
  useEffect(() => {
    if (!('permissions' in navigator) || typeof navigator.permissions.query !== 'function') {
      return;
    }
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((result) => {
        if (!cancelled && result.state === 'granted') {
          locateUser(true);
        }
      })
      .catch(() => {
        // Permissions API unsupported or blocked in iframe; wait for user tap
      });
    return () => {
      cancelled = true;
    };
  }, [locateUser]);

  const rankedSpots: RankedSpot[] = useMemo(() => {
    const withDistance: RankedSpot[] = config.spots.map((spot) => {
      if (!userCoords) {
        return { ...spot, distanceKm: null, bearingDeg: null };
      }
      const target = { lat: spot.lat, lng: spot.lng };
      return {
        ...spot,
        distanceKm: calculateDistanceKm(userCoords, target),
        bearingDeg: calculateBearingDeg(userCoords, target),
      };
    });

    if (!userCoords) return withDistance;
    return withDistance.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }, [config.spots, userCoords]);

  function handleClearLocation() {
    setUserCoords(null);
    setStatus('idle');
    setErrorMessage(null);
  }

  async function handleShareApp() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${config.subtitle} — ${config.title}`,
          text: 'Find the nearest Kaar-e-Kamal winter clothes collection point.',
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setAppShared(true);
      window.setTimeout(() => setAppShared(false), 2000);
    } catch {
      // Ignore copy errors in restricted contexts
    }
  }

  const hasLocated = userCoords !== null;
  const featuredSpot = hasLocated ? rankedSpots[0] : null;
  const listSpots = hasLocated ? rankedSpots.slice(1) : rankedSpots;

  return (
    <div className="min-h-dvh bg-black text-slate-100 flex flex-col">
      {/* Compact sticky top bar (56px — stays well below 15% mobile height) */}
      <header className="sticky top-0 z-30 h-14 bg-black/90 backdrop-blur-md border-b border-slate-900">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <BrandLogo variant="compact" />

          <button
            type="button"
            onClick={handleShareApp}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-2.5 text-sm text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {appShared ? (
              <>
                <Check className="h-4 w-4 text-[#5db2e8] shrink-0" aria-hidden="true" />
                <span className="text-[#5db2e8]">Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full bg-gradient-to-b from-black via-black to-[#050a11]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 pt-8 pb-16 sm:pt-12 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left column: Brand emblem, purpose, primary locator action */}
            <section className="lg:col-span-5 lg:sticky lg:top-24 flex flex-col items-center text-center lg:items-start lg:text-left">
              <BrandLogo variant="hero" />

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                <span>{config.subtitle}</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">
                  {config.spots.length}{' '}
                  {config.spots.length === 1 ? 'collection point' : 'collection points'}
                </span>
              </div>

              <h1 className="mt-2.5 text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.15] [text-wrap:balance]">
                {config.title}
              </h1>

              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-400">
                Drop off clean, gently used winter clothes at our nearest volunteer home for street distribution. Open directions in Google Maps and call or message the volunteer before arriving.
              </p>

              {/* Primary thumb-friendly action */}
              <div className="mt-7 w-full max-w-sm lg:max-w-none flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => locateUser(false)}
                  disabled={status === 'locating'}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#1a6fa6] px-6 py-3 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-[#217eb9] active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer"
                >
                  {status === 'locating' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Finding your location…</span>
                    </>
                  ) : hasLocated ? (
                    <>
                      <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Update my location</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Find nearest spot</span>
                    </>
                  )}
                </button>

                {hasLocated && userCoords && (
                  <div className="flex items-center justify-center lg:justify-between gap-4 text-xs">
                    <p className="text-slate-400 font-mono tabular-nums">
                      Your location · {formatCoords(userCoords)}
                    </p>
                    <button
                      type="button"
                      onClick={handleClearLocation}
                      className="inline-flex min-h-[36px] items-center gap-1 text-slate-500 hover:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Error feedback */}
              {status === 'error' && errorMessage && (
                <div
                  role="alert"
                  className="mt-4 w-full max-w-sm lg:max-w-none rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-left flex items-start gap-2.5"
                >
                  <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-sm leading-relaxed text-amber-100/90">
                    {errorMessage}
                  </p>
                </div>
              )}
            </section>

            {/* Right column: Nearest featured spot + all collection points */}
            <section className="lg:col-span-7 flex flex-col">
              {featuredSpot && (
                <div className="mb-8">
                  <SpotCard
                    spot={featuredSpot}
                    userCoords={userCoords}
                    isNearest={true}
                    index={0}
                    variant="featured"
                  />
                </div>
              )}

              <div>
                <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-800">
                  <h2 className="text-sm font-medium text-slate-300">
                    {hasLocated
                      ? listSpots.length > 0
                        ? 'Other collection points'
                        : 'No other collection points'
                      : 'All collection points'}
                  </h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {hasLocated
                      ? 'Sorted nearest first'
                      : 'Tap directions to open Google Maps'}
                  </span>
                </div>

                {listSpots.length > 0 ? (
                  <div>
                    {listSpots.map((spot, idx) => (
                      <SpotCard
                        key={spot.id}
                        spot={spot}
                        userCoords={userCoords}
                        isNearest={false}
                        index={hasLocated ? idx + 1 : idx}
                        variant="list-item"
                      />
                    ))}
                  </div>
                ) : hasLocated ? (
                  <p className="py-6 text-sm text-slate-500">
                    Only one collection point is currently listed.
                  </p>
                ) : null}
              </div>

              {/* Practical winter drive reminder */}
              <div className="mt-10 pt-8 border-t border-slate-900">
                <h2 className="text-sm font-medium text-slate-300">
                  Most helpful winter donations
                </h2>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
                  <div>
                    <p className="font-medium text-slate-200">Warm outerwear</p>
                    <p className="mt-1 text-slate-400 leading-relaxed">
                      Jackets, coats, sweaters, and shawls in clean, wearable condition.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">Night essentials</p>
                    <p className="mt-1 text-slate-400 leading-relaxed">
                      Blankets, quilts, wool caps, scarves, gloves, and warm socks.
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-slate-200">Quick packing tip</p>
                    <p className="mt-1 text-slate-400 leading-relaxed">
                      Place dry items in a tied bag so volunteers can sort and distribute faster.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-900 bg-[#050a11]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Kaar-e-Kamal ITU · Donate for afterlife</span>
          <span>Distances are straight-line estimates; routes open in Google Maps.</span>
        </div>
      </footer>
    </div>
  );
}
