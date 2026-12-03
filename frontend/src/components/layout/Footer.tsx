import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { env } from '../../config/env';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#090B16]/90">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-[#7C81A6] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <Layers className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
            BrandSynth AI
          </span>
          <span className="text-white/15">•</span>
          <span>Multi-Agent Brand Identity Synthesis Studio</span>
          <span className="text-white/15">•</span>
          <span>
            Mode:{' '}
            <strong className="font-medium text-slate-300">
              {env.useMockApi ? 'Local Mock Service' : 'Live Gateway API'}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-5">
          <Link to="/" className="transition-colors hover:text-white">
            Overview
          </Link>
          <Link to="/dashboard" className="transition-colors hover:text-white">
            Dashboard
          </Link>
          <Link to="/brands/new" className="transition-colors hover:text-white">
            Create Brief
          </Link>
        </div>
      </div>
    </footer>
  );
}
