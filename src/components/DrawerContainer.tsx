import React, { useEffect } from 'react';
import { Flame, Globe2, Hammer, ScrollText, Trophy } from 'lucide-react';
import { ArsenalTab, DrawerCategory, VaultTab } from '../types/game';
import { resolveAssetUrl } from '../utils/assetUrl';

interface DrawerContainerProps {
  activeDrawer: DrawerCategory | null;
  arsenalTab: ArsenalTab;
  vaultTab: VaultTab;
  claimableAchievements: number;
  onChangeArsenalTab: (tab: ArsenalTab) => void;
  onChangeVaultTab: (tab: VaultTab) => void;
  onClose: () => void;
  tutorialActive?: boolean;
  children: React.ReactNode;
}

const DRAWER_META: Record<
  DrawerCategory,
  { title: string; subtitle: string; icon: React.ReactNode }
> = {
  arsenal: {
    title: 'Arsenal & Upgrades',
    subtitle: 'Weapons, gear enhancements, and permanent miner skills',
    icon: <Hammer className="h-5 w-5 text-sky-300" />,
  },
  forge: {
    title: 'Crystal Forge',
    subtitle: 'Smelt collected materials into mythic tools and relics',
    icon: <Flame className="h-5 w-5 text-violet-300" />,
  },
  zones: {
    title: 'Mining Realms',
    subtitle: 'Travel to deeper zones with richer shard multipliers',
    icon: <Globe2 className="h-5 w-5 text-emerald-300" />,
  },
  vault: {
    title: 'Vault & Museum',
    subtitle: 'Trophy collection, milestones, bag, and journal flashbacks',
    icon: <Trophy className="h-5 w-5 text-amber-300" />,
  },
  quests: {
    title: 'Master Flint Quests',
    subtitle: 'Expedition assignments and guild bounties',
    icon: <ScrollText className="h-5 w-5 text-cyan-300" />,
  },
};

export const DrawerContainer: React.FC<DrawerContainerProps> = ({
  activeDrawer,
  arsenalTab,
  vaultTab,
  claimableAchievements,
  onChangeArsenalTab,
  onChangeVaultTab,
  onClose,
  tutorialActive = false,
  children,
}) => {
  useEffect(() => {
    if (!activeDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDrawer, onClose]);

  if (!activeDrawer) return null;

  const meta = DRAWER_META[activeDrawer];

  return (
    <div
      className="fixed inset-0 z-[35] flex items-end justify-center bg-slate-950/60 px-2 pb-[82px] backdrop-blur-[2px] sm:px-4 sm:pb-[90px]"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={`animate-drawer-up crystal-panel flex w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl rounded-b-xl shadow-[0_-14px_45px_rgba(2,6,23,0.92)] sm:rounded-t-3xl sm:rounded-b-2xl ${
          tutorialActive
            ? 'max-h-[calc(100dvh-248px)] min-[760px]:max-h-[68dvh] sm:max-h-[75dvh]'
            : 'max-h-[calc(100dvh-116px)] sm:max-h-[78dvh]'
        }`}
      >
        {/* Drawer Header + Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-700/70 bg-slate-950/55 px-3 py-2 sm:gap-2 sm:px-5 sm:py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="crystal-hud-bar flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9">
              {meta.icon}
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm leading-tight font-extrabold text-white sm:text-lg">
                {meta.title}
              </h2>
              <p className="hidden text-[11px] text-slate-300 sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-xl transition hover:scale-105 active:scale-95 sm:order-3 sm:min-h-[40px] sm:min-w-[40px]"
            aria-label="Close drawer"
            title="Close drawer"
          >
            <img
              src={resolveAssetUrl('/assets/game/ui/btn_close.png')}
              alt="Close"
              className="h-7 w-9 object-contain sm:h-8 sm:w-10"
            />
          </button>

          {(activeDrawer === 'arsenal' || activeDrawer === 'vault') && (
            <div className="flex w-full items-center justify-center sm:order-2 sm:w-auto sm:justify-end">
              {activeDrawer === 'arsenal' && (
                <div className="crystal-hud-bar flex w-full items-center gap-1 rounded-xl p-0.5 sm:w-auto sm:p-1">
                  <button
                    type="button"
                    onClick={() => onChangeArsenalTab('weapons')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-3 sm:py-1 ${
                      arsenalTab === 'weapons'
                        ? 'crystal-btn-blue text-white'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Weapons
                  </button>
                  <button
                    type="button"
                    data-tutorial-target="arsenal_upgrades_tab"
                    onClick={() => onChangeArsenalTab('upgrades')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-3 sm:py-1 ${
                      arsenalTab === 'upgrades'
                        ? 'crystal-btn-blue text-white'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Upgrades
                  </button>
                  <button
                    type="button"
                    data-tutorial-target="arsenal_items_tab"
                    onClick={() => onChangeArsenalTab('items')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-3 sm:py-1 ${
                      arsenalTab === 'items'
                        ? 'crystal-btn-gold'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Items
                  </button>
                </div>
              )}

              {activeDrawer === 'vault' && (
                <div className="crystal-hud-bar flex w-full items-center gap-1 rounded-xl p-0.5 sm:w-auto sm:p-1">
                  <button
                    type="button"
                    onClick={() => onChangeVaultTab('trophies')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-2.5 sm:py-1 ${
                      vaultTab === 'trophies'
                        ? 'crystal-btn-blue text-white'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Museum
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVaultTab('achievements')}
                    className={`crystal-btn relative flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg px-2 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-2.5 sm:py-1 ${
                      vaultTab === 'achievements'
                        ? 'crystal-btn-gold'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    <span>Goals</span>
                    {claimableAchievements > 0 && (
                      <span className="rounded-full bg-emerald-400 px-1.5 py-0.5 font-mono-num text-[10px] font-black text-slate-950">
                        {claimableAchievements}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVaultTab('inventory')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-2.5 sm:py-1 ${
                      vaultTab === 'inventory'
                        ? 'crystal-btn-purple text-white'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Bag
                  </button>
                  <button
                    type="button"
                    data-tutorial-target="vault_journal_tab"
                    onClick={() => onChangeVaultTab('journal')}
                    className={`crystal-btn min-h-[34px] flex-1 rounded-lg px-2 py-0.5 text-xs font-extrabold whitespace-nowrap sm:min-h-[36px] sm:flex-initial sm:px-2.5 sm:py-1 ${
                      vaultTab === 'journal'
                        ? 'crystal-btn-gold'
                        : 'crystal-btn-slate text-slate-300'
                    }`}
                  >
                    Journal
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Drawer Content */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  );
};
