import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  FolderKanban,
  Home,
  Layers,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { env } from '../../config/env';
import { Badge } from '../ui/Badge';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export interface AppLayoutProps {
  children: ReactNode;
}

const SIDEBAR_ITEMS = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/dashboard', label: 'Brand Projects', icon: FolderKanban, end: false },
  { to: '/brands/new', label: 'New Brand Brief', icon: PlusCircle, end: true },
];

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLanding = location.pathname === '/';

  function renderSidebarContent(onNavigate?: () => void) {
    return (
      <div className="flex h-full flex-col justify-between p-4">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <Link
              to="/"
              onClick={onNavigate}
              className="flex items-center gap-2.5 text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.75)] ring-1 ring-white/20">
                <Layers className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <span className="block font-display text-sm font-bold tracking-tight text-white">
                  BrandSynth{' '}
                  <span className="text-[#A78BFA]">AI</span>
                </span>
                <span className="block text-[11px] text-[#7C81A6]">
                  Brand Studio
                </span>
              </div>
            </Link>

            {onNavigate && (
              <button
                type="button"
                onClick={onNavigate}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9BA0C0] hover:bg-white/[0.06] hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#686D8E]">
              Workspace
            </p>
            <nav aria-label="Workspace sidebar" className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-violet-500/20 to-indigo-500/10 text-white ring-1 ring-inset ring-violet-400/30 shadow-[0_4px_18px_-8px_rgba(139,92,246,0.5)]'
                          : 'text-[#9BA0C0] hover:bg-white/[0.05] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#A78BFA]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#171B30]/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              Pipeline Status
            </span>
            <Badge variant={env.useMockApi ? 'warning' : 'success'} dot>
              {env.useMockApi ? 'Mock' : 'Live'}
            </Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-[#8489AB]">
            {env.useMockApi
              ? 'Local deterministic mock service active for offline walkthroughs.'
              : 'Connected to Express gateway API for live brand synthesis.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#090B16] text-slate-100">
      {/* Ambient Radial Mesh Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="animate-ambient-pulse absolute -top-40 left-1/4 h-[420px] w-[520px] rounded-full bg-[#8B5CF6]/12 blur-[130px]" />
        <div className="absolute top-1/3 -right-32 h-[380px] w-[420px] rounded-full bg-[#6366F1]/10 blur-[130px]" />
      </div>

      {isLanding ? (
        <>
          <Navbar />
          <main className="relative z-10 flex-1">{children}</main>
          <Footer />
        </>
      ) : (
        <div className="relative z-10 flex min-h-screen flex-1">
          {/* Desktop Sidebar */}
          <aside className="hidden w-64 shrink-0 border-r border-white/[0.06] bg-[#111426]/90 backdrop-blur-xl lg:block">
            <div className="sticky top-0 h-screen overflow-y-auto">
              {renderSidebarContent()}
            </div>
          </aside>

          {/* Mobile Drawer Overlay */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-black/70 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
                aria-hidden="true"
              />
              <aside className="relative z-10 w-72 max-w-[85vw] border-r border-white/10 bg-[#111426] shadow-2xl">
                {renderSidebarContent(() => setMobileMenuOpen(false))}
              </aside>
            </div>
          )}

          {/* Main Workspace Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="lg:hidden">
              <Navbar
                showSidebarTrigger
                onOpenMobileMenu={() => setMobileMenuOpen(true)}
              />
            </div>

            <main className="flex-1 animate-page-enter">{children}</main>
            <Footer />
          </div>
        </div>
      )}
    </div>
  );
}
