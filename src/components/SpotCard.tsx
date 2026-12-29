import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
  User,
} from 'lucide-react';
import type { CollectionSpot } from '../config/spots';
import {
  bearingToCardinal,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPinUrl,
  formatCoords,
  formatDistance,
  type Coordinates,
} from '../utils/geo';

export interface RankedSpot extends CollectionSpot {
  distanceKm: number | null;
  bearingDeg: number | null;
}

interface SpotCardProps {
  spot: RankedSpot;
  userCoords: Coordinates | null;
  isNearest: boolean;
  index: number;
  variant: 'featured' | 'list-item';
}

function buildWhatsAppUrl(rawNumber: string, spotName: string): string | null {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 10) return null;

  let normalized = digits;
  // Convert Pakistani local mobile format (03XXXXXXXXX) to international format
  if (digits.length === 11 && digits.startsWith('03')) {
    normalized = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    normalized = `92${digits}`;
  }

  const text = encodeURIComponent(
    `Assalam-o-Alaikum, I would like to drop off winter clothes at ${spotName} for the Kaar-e-Kamal drive.`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

function buildTelHref(rawPhone: string): string {
  return `tel:${rawPhone.replace(/[^\d+]/g, '')}`;
}

export function SpotCard({
  spot,
  userCoords,
  isNearest,
  index,
  variant,
}: SpotCardProps) {
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null);

  const destination: Coordinates = { lat: spot.lat, lng: spot.lng };
  const directionsUrl = buildGoogleMapsDirectionsUrl(destination, userCoords);
  const pinUrl = buildGoogleMapsPinUrl(destination);
  const coordsLabel = formatCoords(destination);

  const whatsappUrl = spot.phone ? buildWhatsAppUrl(spot.phone, spot.name) : null;
  const hasContactInfo = Boolean(spot.contactName || spot.phone || spot.contactDetails);

  async function handleCopyCoords() {
    try {
      await navigator.clipboard.writeText(coordsLabel);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = coordsLabel;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedCoords(true);
        window.setTimeout(() => setCopiedCoords(false), 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  async function handleShare() {
    const shareText = [
      spot.name,
      spot.address,
      spot.hours ? `Hours: ${spot.hours}` : null,
      spot.contactName ? `Contact: ${spot.contactName}` : null,
      spot.phone ? `Phone: ${spot.phone}` : null,
      spot.contactDetails,
      pinUrl,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${spot.name} — Kaar-e-Kamal Winter Drive`,
          text: shareText,
          url: pinUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(pinUrl);
      setSharedFeedback('Link copied');
      window.setTimeout(() => setSharedFeedback(null), 2000);
    } catch {
      setSharedFeedback('Copy failed');
      window.setTimeout(() => setSharedFeedback(null), 2000);
    }
  }

  const distanceBlock =
    spot.distanceKm !== null ? (
      <div className="flex items-center gap-2 text-[#5db2e8] shrink-0">
        {spot.bearingDeg !== null && (
          <svg
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-200"
            style={{ transform: `rotate(${Math.round(spot.bearingDeg)}deg)` }}
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8 1.5l4.2 12L8 10.6 3.8 13.5 8 1.5z" />
          </svg>
        )}
        <span className="font-mono text-sm font-medium tabular-nums whitespace-nowrap">
          {formatDistance(spot.distanceKm)}
        </span>
        {spot.bearingDeg !== null && (
          <span className="font-mono text-xs text-slate-400 whitespace-nowrap">
            {bearingToCardinal(spot.bearingDeg)}
          </span>
        )}
      </div>
    ) : null;

  if (variant === 'featured') {
    return (
      <article
        id="nearest-spot"
        className="rounded-2xl bg-[#0b131d] border border-[#2a7fb8]/45 p-5 sm:p-6 transition-colors duration-200"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#5db2e8]">
            <span className="font-medium">
              {isNearest ? 'Nearest collection point' : `Point 0${index + 1}`}
            </span>
            {spot.hours && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400">{spot.hours}</span>
              </>
            )}
          </div>
          {distanceBlock}
        </div>

        <h2 className="mt-2.5 text-xl sm:text-2xl font-semibold tracking-tight text-white [text-wrap:balance]">
          {spot.name}
        </h2>

        {spot.address && (
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-300">
            {spot.address}
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
          <span>{coordsLabel}</span>
          {spot.distanceKm !== null && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-sans"></span>
            </>
          )}
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-[#1a6fa6] px-5 py-3 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-[#217eb9] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap"
          >
            <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Open in Google Maps</span>
          </a>

          <div className="flex items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={handleCopyCoords}
              className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200 transition-colors duration-150 hover:border-slate-700 hover:bg-slate-900/70 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer"
            >
              {copiedCoords ? (
                <>
                  <Check className="h-4 w-4 text-[#5db2e8] shrink-0" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>Copy coords</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2.5 text-sm text-slate-200 transition-colors duration-150 hover:border-slate-700 hover:bg-slate-900/70 focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap cursor-pointer"
            >
              {sharedFeedback ? (
                <>
                  <Check className="h-4 w-4 text-[#5db2e8] shrink-0" aria-hidden="true" />
                  <span>{sharedFeedback}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {hasContactInfo && (
          <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Volunteer pickup contact</span>
              </div>
              {spot.contactName && (
                <p className="mt-1 text-sm font-medium text-slate-100">
                  {spot.contactName}
                </p>
              )}
              {spot.contactDetails && (
                <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                  {spot.contactDetails}
                </p>
              )}
            </div>

            {(spot.phone || whatsappUrl) && (
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {spot.phone && (
                  <a
                    href={buildTelHref(spot.phone)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2 text-sm text-slate-100 hover:border-slate-700 hover:bg-slate-900/70 font-mono tabular-nums transition-colors whitespace-nowrap"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#5db2e8] shrink-0" aria-hidden="true" />
                    <span>{spot.phone}</span>
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-800 px-3.5 py-2 text-sm text-slate-100 hover:border-slate-700 hover:bg-slate-900/70 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#5db2e8] shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="py-5 border-b border-slate-800/80 last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-base sm:text-lg font-semibold text-slate-100 leading-snug">
              {spot.name}
            </h3>
            {distanceBlock}
          </div>

          {spot.address && (
            <p className="mt-1 text-sm text-slate-400 leading-relaxed">
              {spot.address}
            </p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums text-slate-400">
              {coordsLabel}
            </span>
            {spot.hours && (
              <>
                <span aria-hidden="true">·</span>
                <span>{spot.hours}</span>
              </>
            )}
          </div>

          {hasContactInfo && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
              {spot.contactName && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                  <User className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{spot.contactName}</span>
                </span>
              )}
              {spot.contactDetails && (
                <>
                  {spot.contactName && (
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span className="text-slate-400">{spot.contactDetails}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#5db2e8] hover:text-[#86caf5] transition-colors whitespace-nowrap"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Directions</span>
        </a>

        {spot.phone && (
          <a
            href={buildTelHref(spot.phone)}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-slate-200 hover:text-[#5db2e8] font-mono tabular-nums transition-colors whitespace-nowrap"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{spot.phone}</span>
          </a>
        )}

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-slate-300 hover:text-[#5db2e8] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        )}

        <button
          type="button"
          onClick={handleCopyCoords}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
        >
          {copiedCoords ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#5db2e8] shrink-0" aria-hidden="true" />
              <span className="text-[#5db2e8]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Copy coords</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
        >
          {sharedFeedback ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#5db2e8] shrink-0" aria-hidden="true" />
              <span className="text-[#5db2e8]">{sharedFeedback}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
