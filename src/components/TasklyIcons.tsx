import React from 'react';
import {
  AlarmClock,
  Briefcase,
  Cake,
  Dumbbell,
  Laptop,
  Sparkles,
  Stethoscope,
  Utensils,
} from 'lucide-react';

import { motion } from 'motion/react';

export function ToDoYellowLogo() {
  return (
    <motion.div
      initial={{ scale: 0.88, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.07, y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] shadow-[0_6px_16px_rgba(235,185,62,0.42)]"
    >
      <svg viewBox="0 0 40 40" className="h-8 w-8 overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="todo-yellow-bg" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F9DA78" />
            <stop offset="55%" stopColor="#F4C955" />
            <stop offset="100%" stopColor="#E7B334" />
          </linearGradient>
          <linearGradient id="todo-check-grad" x1="36" y1="6" x2="11" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#FFF7DE" stopOpacity="0.86" />
          </linearGradient>
          <linearGradient id="todo-shadow-grad" x1="38" y1="12" x2="18" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.12" />
          </linearGradient>
          <clipPath id="todo-squircle-clip">
            <path d="M20 0C32.5 0 40 7.5 40 20C40 32.5 32.5 40 20 40C7.5 40 0 32.5 0 20C0 7.5 7.5 0 20 0Z" />
          </clipPath>
        </defs>

        <g clipPath="url(#todo-squircle-clip)">
          <rect width="40" height="40" fill="url(#todo-yellow-bg)" />

          {/* Subtle extruded ribbon depth beneath checkmark matching reference */}
          <motion.path
            d="M15.5 24.5L21 29.8L41.5 9.2L37.2 4.8Z"
            fill="url(#todo-shadow-grad)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Smooth white checkmark extending cleanly to the top-right edge */}
          <motion.path
            d="M11.2 19.8L17.4 25.9L38.8 4.4"
            fill="none"
            stroke="url(#todo-check-grad)"
            strokeWidth="6.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.6 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </g>
      </svg>
    </motion.div>
  );
}

export function TaskCategoryIcon({
  iconType,
  isHighlighted,
}: {
  iconType: string | null;
  isHighlighted?: boolean;
}) {
  const wrapClass = isHighlighted
    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#E06D53] shadow-xs'
    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#1F242D] shadow-[0_2px_8px_rgba(15,23,42,0.05)]';

  switch (iconType) {
    case 'doctor':
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F7D166] text-[#1F242D]">
          <Stethoscope className="h-5 w-5" aria-hidden="true" />
        </span>
      );
    case 'party':
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F7D166] text-[#1F242D]">
          <Cake className="h-5 w-5" aria-hidden="true" />
        </span>
      );
    case 'alarm':
      return (
        <span className={wrapClass}>
          <AlarmClock className="h-4 w-4 text-[#D95D48]" aria-hidden="true" />
        </span>
      );
    case 'yoga':
      return (
        <span className={wrapClass}>
          <Sparkles className="h-4 w-4 text-[#E09F3E]" aria-hidden="true" />
        </span>
      );
    case 'workout':
      return (
        <span className={wrapClass}>
          <Dumbbell className="h-4 w-4 text-[#2B3340]" aria-hidden="true" />
        </span>
      );
    case 'meeting':
      return (
        <span className={wrapClass}>
          <Laptop className="h-4 w-4 text-[#4C6EF5]" aria-hidden="true" />
        </span>
      );
    case 'sushi':
      return (
        <span className={wrapClass}>
          <Utensils className="h-4 w-4 text-[#E8590C]" aria-hidden="true" />
        </span>
      );
    default:
      return (
        <span className={wrapClass}>
          <Briefcase className="h-4 w-4 text-[#495057]" aria-hidden="true" />
        </span>
      );
  }
}

export function MarkCollinsAvatar() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-11 w-11 shrink-0 rounded-full border border-[#E6EAEF]"
      aria-label="Mark Collins profile portrait"
    >
      <circle cx="24" cy="24" r="24" fill="#D4C5B4" />
      <path d="M12 44C13 35 18 31 24 31C30 31 35 35 36 44Z" fill="#2D333B" />
      <circle cx="24" cy="21" r="8.5" fill="#9D6B53" />
      <path d="M14 17C14 11 19 8 24 8C29 8 34 11 34 17H14Z" fill="#B68B59" />
      <rect x="13" y="16" width="22" height="3" rx="1.5" fill="#8E663A" />
      <circle cx="21" cy="21" r="1" fill="#1F242D" />
      <circle cx="27" cy="21" r="1" fill="#1F242D" />
      <path
        d="M21.5 24.5C22.5 25.5 25.5 25.5 26.5 24.5"
        stroke="#4A2D1F"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function AttendeeAvatars({ count }: { count: number }) {
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <div className="flex -space-x-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#F5C6CE] text-[10px] font-semibold text-[#5C2B34]">
          E
        </span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#B8DFD8] text-[10px] font-semibold text-[#1D4E47]">
          J
        </span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#D9D2E9] text-[10px] font-semibold text-[#3C2F57]">
          A
        </span>
      </div>
      <span className="text-[11px] font-medium text-[#8C939E]">
        +{count} attendees
      </span>
    </div>
  );
}

export function GodzillaAlbumArt({ accentColor = '#B52B2B' }: { accentColor?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      className="h-11 w-11 shrink-0 rounded-[10px] shadow-xs"
      aria-hidden="true"
    >
      <rect width="44" height="44" rx="10" fill={accentColor} />
      <circle cx="22" cy="22" r="14" fill="#1D1D1F" opacity="0.22" />
      <rect x="13" y="12" width="18" height="20" rx="2" fill="#2A2B30" />
      <circle cx="22" cy="19" r="3.5" fill="#E8D8C8" />
      <path d="M16 32C16 27 18.5 24 22 24C25.5 24 28 27 28 32Z" fill="#141416" />
    </svg>
  );
}

export function FreelanceIllustration() {
  return (
    <svg
      viewBox="0 10 105 98"
      className="h-28 w-28 shrink-0"
      aria-hidden="true"
    >
      {/* Head */}
      <circle cx="48" cy="34" r="14" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2.5" />
      {/* Hair */}
      <path
        d="M35 30C35 19 44 14 54 16C61 17 64 23 62 30C58 25 46 25 35 30Z"
        fill="#FFFFFF"
        stroke="#1F242D"
        strokeWidth="2.3"
      />
      {/* Glasses */}
      <circle cx="43" cy="35" r="3.8" fill="none" stroke="#1F242D" strokeWidth="2" />
      <circle cx="53" cy="35" r="3.8" fill="none" stroke="#1F242D" strokeWidth="2" />
      <line x1="46.8" y1="35" x2="49.2" y2="35" stroke="#1F242D" strokeWidth="2" />
      {/* Sweater */}
      <path
        d="M24 106C25 76 34 62 48 62C63 62 72 76 74 106Z"
        fill="#1F242D"
      />
      {/* Collar */}
      <path d="M41 62L48 70L55 62" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2" />
      {/* Subtle dots on sweater */}
      <circle cx="36" cy="84" r="1.4" fill="#FFFFFF" />
      <circle cx="44" cy="94" r="1.4" fill="#FFFFFF" />
      <circle cx="60" cy="80" r="1.4" fill="#FFFFFF" />
      <circle cx="64" cy="96" r="1.4" fill="#FFFFFF" />
      {/* Phone/Tablet in hand */}
      <rect
        x="62"
        y="68"
        width="16"
        height="24"
        rx="3"
        transform="rotate(-12 62 68)"
        fill="#FFFFFF"
        stroke="#1F242D"
        strokeWidth="2.2"
      />
    </svg>
  );
}
