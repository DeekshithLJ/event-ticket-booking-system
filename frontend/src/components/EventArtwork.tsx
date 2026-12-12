import { useState } from 'react';
import { Calendar, Cpu, Laugh, Music, Palette, Sparkles, Trophy, Utensils } from 'lucide-react';
import { getCategoryTheme } from '../utils/format';

interface EventArtworkProps {
  name: string;
  category: string;
  code: string;
  imageUrl?: string | null;
  className?: string;
  compact?: boolean;
}

function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const key = category.trim().toLowerCase();
  if (key.includes('music')) return <Music className={className} />;
  if (key.includes('tech')) return <Cpu className={className} />;
  if (key.includes('comedy')) return <Laugh className={className} />;
  if (key.includes('sport')) return <Trophy className={className} />;
  if (key.includes('food') || key.includes('festival')) return <Utensils className={className} />;
  if (key.includes('art')) return <Palette className={className} />;
  if (key.includes('conf')) return <Calendar className={className} />;
  return <Sparkles className={className} />;
}

export function EventArtwork({ name, category, code, imageUrl, className = '', compact = false }: EventArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = getCategoryTheme(category);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15" />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.gradient} text-white select-none ${className}`}
    >
      {/* Subtle geometric pattern */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 400 240"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id={`grid-${code}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="400" height="240" fill={`url(#grid-${code})`} />
        <circle cx="340" cy="40" r="90" fill="white" fillOpacity="0.12" />
        <circle cx="60" cy="210" r="110" fill="white" fillOpacity="0.08" />
      </svg>

      <div className="relative flex h-full w-full flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-wide text-white/95 backdrop-blur-sm">
            {code}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
            <CategoryIcon category={category} className="h-4 w-4 text-white" />
          </div>
        </div>

        {!compact && (
          <div className="mt-auto pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">{category}</p>
            <p className="line-clamp-1 text-lg font-bold tracking-tight text-white drop-shadow-sm">{name}</p>
          </div>
        )}
      </div>
    </div>
  );
}
