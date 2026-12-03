import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { BrandCreatePage } from './pages/BrandCreatePage';
import { BrandResultsPage } from './pages/BrandResultsPage';
import { DashboardPage } from './pages/DashboardPage';
import { GenerationProgressPage } from './pages/GenerationProgressPage';
import { LandingPage } from './pages/LandingPage';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-sm font-semibold text-[#A78BFA]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-white">
        Page not found
      </h1>
      <p className="mt-2.5 text-sm text-[#9BA0C0]">
        The route you requested does not exist in BrandSynth AI.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-xl border border-white/15 bg-[#171B30] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-violet-400/40 hover:text-white"
        >
          Go Home
        </Link>
        <Link
          to="/dashboard"
          className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(139,92,246,0.55)] hover:brightness-110"
        >
          Open Dashboard
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/brands/new" element={<BrandCreatePage />} />
          <Route
            path="/brands/:projectId/generating"
            element={<GenerationProgressPage />}
          />
          <Route path="/brands/:projectId" element={<BrandResultsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}

export default App;
