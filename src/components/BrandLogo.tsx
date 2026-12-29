import { useState } from 'react';

interface BrandLogoProps {
  variant?: 'hero' | 'compact';
}

export function BrandLogo({ variant = 'hero' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
        {!imgFailed ? (
          <img
            src="/assets/aistudio/image_53bbc35d.png"
            alt="Kaar-e-Kamal"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-8 w-8 rounded object-cover object-top"
          />
        ) : (
          <svg
            viewBox="0 0 32 32"
            className="h-7 w-7 text-[#217eb9]"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="16" cy="9" r="3" />
            <path d="M16 14c-3.5 0-6.5-2.5-9-5 1.8 5 4.8 9.2 9 14 4.2-4.8 7.2-9 9-14-2.5 2.5-5.5 5-9 5z" />
          </svg>
        )}
        <span className="font-display text-[15px] font-semibold tracking-tight text-slate-100">
          Kaar-e-Kamal
        </span>
      </div>
    );
  }

  if (imgFailed) {
    return (
      <div className="flex flex-col items-start gap-2 py-2">
        <span className="font-display text-2xl font-semibold tracking-wider text-slate-100">
          KAAR-e-KAMAL
        </span>
        <span className="text-sm text-slate-400">Donate for afterlife</span>
      </div>
    );
  }

  return (
    <div className="inline-block bg-black">
      <img
        src="/assets/aistudio/image_53bbc35d.png"
        alt="Kaar-e-Kamal — Donate for afterlife"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-44 w-44 sm:h-48 sm:w-48 lg:h-52 lg:w-52 object-contain select-none"
      />
    </div>
  );
}
