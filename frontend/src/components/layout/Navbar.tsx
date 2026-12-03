import { Link, NavLink } from 'react-router-dom';
import { Layers, Menu, PlusCircle } from 'lucide-react';
import { env } from '../../config/env';
import { Badge } from '../ui/Badge';

export interface NavbarProps {
  onOpenMobileMenu?: () => void;
  showSidebarTrigger?: boolean;
}

export function Navbar({
  onOpenMobileMenu,
  showSidebarTrigger = false,
}: NavbarProps) {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-violet-500/18 text-white ring-1 ring-violet-400/30'
        : 'text-[#9BA0C0] hover:bg-white/[0.06] hover:text-white'
    }`;

  return (
    <header className="glass-panel sticky top-0 z-30 border-b border-white/[0.07]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          {showSidebarTrigger && onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-[#171B30] text-slate-200 hover:border-violet-400/40 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <Link
            to="/"
            className="group flex items-center gap-2.5 text-white focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.7)] ring-1 ring-white/20 transition-transform duration-200 group-hover:scale-105">
              <Layers className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight">
              BrandSynth{' '}
              <span className="bg-gradient-to-r from-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent">
                AI
              </span>
            </span>
          </Link>

          {env.useMockApi && (
            <Badge
              variant="warning"
              dot
              title="Using local mock API services"
              className="hidden sm:inline-flex"
            >
              Mock Mode
            </Badge>
          )}
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1.5 sm:gap-2"
        >
          <NavLink to="/" end className={navLinkClass}>
            Overview
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            Dashboard
          </NavLink>
          <Link
            to="/brands/new"
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] px-3.5 py-2 text-xs sm:text-sm font-medium text-white shadow-[0_6px_20px_-6px_rgba(139,92,246,0.65)] ring-1 ring-white/15 transition-all hover:brightness-110"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>New Brand</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
