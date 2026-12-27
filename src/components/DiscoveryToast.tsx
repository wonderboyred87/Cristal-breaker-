import React from 'react';
import { AlertTriangle, Flame, Globe2, ScrollText, Sparkles, X } from 'lucide-react';
import { DrawerCategory } from '../types/game';
import { resolveAssetUrl } from '../utils/assetUrl';

export type PopupTone = 'discovery' | 'boss' | 'quest' | 'forge' | 'danger' | 'info';

export interface ToastNotification {
  id: number;
  kicker: string;
  title: string;
  subtitle: string;
  image?: string;
  tone?: PopupTone;
  actionDrawer?: DrawerCategory;
}

interface DiscoveryToastProps {
  messages: ToastNotification[];
  onDismiss: (id: number) => void;
  onAction?: (drawer: DrawerCategory, id: number) => void;
}

const TONE_BORDER: Record<PopupTone, string> = {
  discovery: 'border-amber-400/80 shadow-[0_6px_26px_rgba(245,158,11,0.3)]',
  boss: 'border-rose-400/85 shadow-[0_6px_26px_rgba(244,63,94,0.38)]',
  quest: 'border-sky-400/85 shadow-[0_6px_26px_rgba(56,189,248,0.32)]',
  forge: 'border-violet-400/85 shadow-[0_6px_26px_rgba(168,85,247,0.34)]',
  danger: 'border-red-500/85 shadow-[0_6px_26px_rgba(239,68,68,0.4)]',
  info: 'border-sky-400/60 shadow-[0_6px_22px_rgba(14,165,233,0.22)]',
};

const TONE_KICKER: Record<PopupTone, string> = {
  discovery: 'text-amber-300',
  boss: 'text-rose-300',
  quest: 'text-sky-300',
  forge: 'text-violet-300',
  danger: 'text-red-300',
  info: 'text-sky-300',
};

function renderToneIcon(tone: PopupTone) {
  switch (tone) {
    case 'boss':
    case 'danger':
      return <AlertTriangle className="h-5 w-5 text-rose-300" />;
    case 'quest':
      return <ScrollText className="h-5 w-5 text-sky-300" />;
    case 'forge':
      return <Flame className="h-5 w-5 text-violet-300" />;
    case 'info':
      return <Globe2 className="h-5 w-5 text-sky-300" />;
    default:
      return <Sparkles className="h-5 w-5 text-amber-300" />;
  }
}

export const DiscoveryToast: React.FC<DiscoveryToastProps> = ({
  messages,
  onDismiss,
  onAction,
}) => {
  if (messages.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-scrollbar pointer-events-none fixed top-[44px] right-0 left-0 z-50 flex flex-row items-center gap-2 overflow-x-auto overflow-y-hidden px-2 sm:top-2.5 sm:right-[104px] sm:left-[220px] sm:justify-center sm:gap-2.5 sm:px-2"
    >
      {messages.map((msg) => {
        const tone = msg.tone ?? 'discovery';
        const clickable = Boolean(msg.actionDrawer && onAction);
        return (
          <div
            key={msg.id}
            onClick={() => {
              if (clickable && msg.actionDrawer && onAction) {
                onAction(msg.actionDrawer, msg.id);
              }
            }}
            className={`animate-popup-ltr pointer-events-auto flex w-[calc(100vw-1rem)] max-w-md shrink-0 items-center gap-2 rounded-xl border-2 bg-[#0d162c]/92 px-2.5 py-1 backdrop-blur-md transition sm:w-auto sm:min-w-[280px] sm:gap-2.5 sm:rounded-2xl sm:px-3 sm:py-1.5 ${
              TONE_BORDER[tone]
            } ${clickable ? 'cursor-pointer hover:brightness-110' : ''}`}
          >
            <div className="crystal-hud-bar flex h-7 w-7 shrink-0 items-center justify-center rounded-lg p-1 sm:h-9 sm:w-9 sm:rounded-xl">
              {msg.image ? (
                <img src={resolveAssetUrl(msg.image)} alt="" className="h-full w-full object-contain" />
              ) : (
                renderToneIcon(tone)
              )}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <span className={`text-[9px] font-extrabold tracking-wide uppercase sm:text-[10px] ${TONE_KICKER[tone]}`}>
                  {msg.kicker}
                </span>
                <span className="font-display truncate text-xs font-extrabold text-white sm:text-sm">
                  {msg.title}
                </span>
              </div>
              <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-200 sm:text-[11px]">{msg.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(msg.id);
              }}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white sm:h-8 sm:w-8"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
