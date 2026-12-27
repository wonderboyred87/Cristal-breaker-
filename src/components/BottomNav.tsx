import React from 'react';
import { Crosshair, Flame, Globe2, Hammer, ScrollText, Sparkles, Trophy, Volume2, Zap } from 'lucide-react';
import { DrawerCategory, GameState, PlayerStats, WeaponDef } from '../types/game';
import { formatNum, RARITY_STYLE } from '../utils/format';
import { HorrorThreatState } from './MiningArena';
import { resolveAssetUrl } from '../utils/assetUrl';

interface BottomNavProps {
  state: GameState;
  weapon: WeaponDef;
  stats: PlayerStats;
  horror: HorrorThreatState;
  activeDrawer: DrawerCategory | null;
  onToggleDrawer: (drawer: DrawerCategory) => void;
  forgeCraftableCount: number;
  claimableAchievements: number;
  questReady: boolean;
  tutorialHighlight?: DrawerCategory | 'sound' | null;
}

const CATEGORIES: {
  id: DrawerCategory;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'arsenal',
    label: 'Arsenal',
    icon: <Hammer className="h-3.5 w-3.5 text-sky-300 sm:h-4 sm:w-4" />,
  },
  {
    id: 'forge',
    label: 'Forge',
    icon: <Flame className="h-3.5 w-3.5 text-violet-300 sm:h-4 sm:w-4" />,
  },
  {
    id: 'zones',
    label: 'Realms',
    icon: <Globe2 className="h-3.5 w-3.5 text-emerald-300 sm:h-4 sm:w-4" />,
  },
  {
    id: 'vault',
    label: 'Vault',
    icon: <Trophy className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />,
  },
  {
    id: 'quests',
    label: 'Quests',
    icon: <ScrollText className="h-3.5 w-3.5 text-cyan-300 sm:h-4 sm:w-4" />,
  },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  state,
  weapon,
  stats,
  horror,
  activeDrawer,
  onToggleDrawer,
  forgeCraftableCount,
  claimableAchievements,
  questReady,
  tutorialHighlight = null,
}) => {
  const isResting = horror.phase === 'resting' && horror.restSecondsLeft > 0;
  const rarityStyle = RARITY_STYLE[weapon.rarity];

  return (
    <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 flex flex-col items-center">
      {/* Compact Bottom Status & Category Dock */}
      <div className="pointer-events-auto w-full border-t-2 border-[#2b4570] bg-gradient-to-b from-[#131e3a]/95 to-[#070d1b]/98 shadow-[0_-8px_28px_rgba(2,6,23,0.9)] backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:px-4 sm:pt-1.5">
          {/* Row 1: Compact Resources, Equipped Weapon & Sound Meter */}
          <div className="mb-1 flex flex-nowrap items-center justify-between gap-1.5 border-b border-slate-800/80 pb-1 text-[11px] sm:mb-1.5 sm:gap-2 sm:pb-1.5">
            {/* Currencies */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1">
                <img src={resolveAssetUrl('/assets/game/ui/coin_icon.png')} alt="Points" className="h-3.5 w-3.5 shrink-0 object-contain sm:h-4 sm:w-4" />
                <span className="font-mono-num font-extrabold text-amber-200">
                  {formatNum(state.points)}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <img src={resolveAssetUrl('/assets/game/ui/shard_cluster.png')} alt="Shards" className="h-3.5 w-3.5 shrink-0 object-contain sm:h-4 sm:w-4" />
                <span className="font-mono-num font-extrabold text-sky-200">
                  {formatNum(state.shards)}
                </span>
              </div>
            </div>

            {/* Compact Equipped Gear + Stats */}
            <div className="hidden items-center gap-2.5 md:flex">
              <div className="flex items-center gap-1.5">
                <img src={resolveAssetUrl(weapon.sprite)} alt={weapon.name} className="h-5 w-5 object-contain" />
                <span className={`font-display font-bold ${rarityStyle.text}`}>
                  {weapon.name}
                </span>
                <span className="font-mono-num text-slate-400">
                  Lv.{state.ownedWeapons[weapon.id]?.level ?? 1}
                </span>
              </div>
              <span className="text-slate-700" aria-hidden="true">|</span>
              <span className="flex items-center gap-1 font-mono-num font-bold text-amber-300">
                <Zap className="h-3 w-3" />
                {formatNum(stats.damagePerHit)}
              </span>
              <span className="flex items-center gap-1 font-mono-num font-bold text-rose-300">
                <Crosshair className="h-3 w-3" />
                {stats.critChance}%
              </span>
              <span className="flex items-center gap-1 font-mono-num font-bold text-sky-300">
                <Sparkles className="h-3 w-3" />
                {Number(stats.shardMultiplier.toFixed(2))}x
              </span>
            </div>

            {/* Sound Meter (sole threat indicator) */}
            <div
              data-tutorial-target="sound"
              className={`flex min-w-[122px] items-center justify-end gap-1 rounded-lg px-1.5 py-0.5 sm:min-w-[185px] sm:gap-1.5 ${
                tutorialHighlight === 'sound'
                  ? 'ring-2 ring-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                  : ''
              }`}
            >
              {isResting ? (
                <span className="font-mono-num font-extrabold whitespace-nowrap text-rose-300">
                  Rest · {horror.restSecondsLeft}s
                </span>
              ) : (
                <>
                  <Volume2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      horror.noiseLevel >= 100 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-[10px] font-bold text-slate-300 uppercase">Sound</span>
                  <div className="h-1.5 w-11 overflow-hidden rounded-full bg-slate-900 sm:h-2 sm:flex-1">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${Math.min(100, horror.noiseLevel)}%`,
                        background:
                          horror.noiseLevel >= 100
                            ? 'linear-gradient(90deg, #dc2626, #f43f5e)'
                            : horror.noiseLevel >= 65
                            ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                            : 'linear-gradient(90deg, #38bdf8, #818cf8)',
                      }}
                    />
                  </div>
                  <span
                    className={`font-mono-num w-8 text-right font-extrabold ${
                      horror.noiseLevel >= 100
                        ? 'text-rose-400'
                        : horror.noiseLevel >= 65
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {Math.floor(Math.min(100, horror.noiseLevel))}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Row 2: 5 Category Drawer Buttons (compact mobile stack) */}
          <nav aria-label="Category Drawers" className="grid grid-cols-5 gap-1 sm:gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = activeDrawer === cat.id;
              const isTutTarget = tutorialHighlight === cat.id;
              const badgeCount =
                cat.id === 'forge'
                  ? forgeCraftableCount
                  : cat.id === 'vault'
                  ? claimableAchievements
                  : cat.id === 'quests' && questReady
                  ? 1
                  : 0;

              return (
                <button
                  key={cat.id}
                  type="button"
                  data-tutorial-target={`nav_${cat.id}`}
                  onClick={() => onToggleDrawer(cat.id)}
                  aria-expanded={active}
                  className={`relative flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-0.5 text-[10px] leading-none font-extrabold transition active:scale-95 sm:min-h-[42px] sm:flex-row sm:gap-1.5 sm:rounded-xl sm:px-2 sm:py-1 sm:text-xs ${
                    active
                      ? 'crystal-panel-active text-white'
                      : 'crystal-hud-bar text-slate-200 hover:brightness-115'
                  } ${
                    isTutTarget && !active
                      ? 'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                      : ''
                  }`}
                >
                  {cat.icon}
                  <span className="whitespace-nowrap">{cat.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`absolute -top-1 right-0 flex h-3.5 min-w-[14px] items-center justify-center rounded-full border border-slate-950 px-1 font-mono-num text-[9px] font-black text-slate-950 sm:-right-0.5 sm:h-4 sm:min-w-[16px] sm:text-[10px] ${
                        cat.id === 'quests'
                          ? 'bg-amber-400'
                          : cat.id === 'forge'
                          ? 'bg-emerald-400'
                          : 'bg-amber-300'
                      }`}
                    >
                      {cat.id === 'quests' ? '!' : badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};
