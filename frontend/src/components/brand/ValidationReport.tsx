import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  ConsistencyValidationReport,
  ValidationIssueSeverity,
  ValidationOverallStatus,
} from '../../types/brand';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

export interface ValidationReportProps {
  validation: ConsistencyValidationReport;
}

const STATUS_BADGE: Record<
  ValidationOverallStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  pass: { label: 'PASS', variant: 'success' },
  warn: { label: 'WARN', variant: 'warning' },
  fail: { label: 'FAIL', variant: 'danger' },
};

const SEVERITY_BADGE: Record<
  ValidationIssueSeverity,
  'danger' | 'warning' | 'neutral'
> = {
  critical: 'danger',
  major: 'warning',
  minor: 'neutral',
};

export function ValidationReport({ validation }: ValidationReportProps) {
  const statusMeta =
    STATUS_BADGE[validation.overallStatus] ?? STATUS_BADGE.warn;
  const checkEntries = Object.values(validation.checks);
  const clampedScore = Math.max(
    0,
    Math.min(100, validation.validationScore),
  );

  return (
    <Card glow>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="text-lg">
                05 · Consistency Validation Report
              </CardTitle>
              <CardDescription>
                Cross-agent verification of completeness, HEX validity, WCAG AA contrast, and alignment
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#111426] px-3.5 py-2 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7C81A6]">
                Score
              </p>
              <p className="font-display text-xl font-bold tabular-nums text-white">
                {clampedScore}
                <span className="text-xs font-normal text-[#7C81A6]">/100</span>
              </p>
            </div>
            <Badge variant={statusMeta.variant} dot>
              {statusMeta.label}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-7">
        {/* Progress Bar */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-[#9BA0C0]">
            <span>Overall Brand Consistency Score</span>
            <span className="font-mono font-semibold tabular-nums text-white">
              {clampedScore}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#090B16] ring-1 ring-white/[0.07]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                validation.overallStatus === 'pass'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : validation.overallStatus === 'warn'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-400'
                    : 'bg-gradient-to-r from-rose-500 to-pink-500'
              }`}
              style={{ width: `${clampedScore}%` }}
            />
          </div>
        </div>

        {/* Validation Check Matrix */}
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            Validation Checks
          </h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {checkEntries.map((check) => (
              <div
                key={check.label}
                className={`rounded-2xl border p-4 ${
                  check.passed
                    ? 'border-emerald-500/25 bg-emerald-950/15'
                    : 'border-amber-500/30 bg-amber-950/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-semibold text-white">
                    {check.label}
                  </span>
                  {check.passed ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-400"
                      aria-label="Passed"
                    />
                  ) : (
                    <XCircle
                      className="h-4 w-4 shrink-0 text-amber-400"
                      aria-label="Needs attention"
                    />
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#B4B8D4]">
                  {check.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Internal Contradictions */}
        {validation.internalContradictions.length > 0 && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Internal Contradictions Detected
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-amber-100/90">
              {validation.internalContradictions.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Issues List */}
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[#8D92B5]">
            Findings & Severity ({validation.issues.length})
          </h3>
          {validation.issues.length === 0 ? (
            <p className="rounded-2xl border border-white/[0.07] bg-[#111426]/80 px-4 py-3.5 text-sm text-[#9BA0C0]">
              No consistency issues detected across brand strategy or visual identity.
            </p>
          ) : (
            <div className="space-y-3">
              {validation.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#111426]/90 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Badge variant={SEVERITY_BADGE[issue.severity]}>
                        {issue.severity.toUpperCase()}
                      </Badge>
                      <span className="font-display text-sm font-semibold text-white">
                        {issue.category}
                      </span>
                    </div>
                    <span className="rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-[#8D92B5]">
                      {issue.affectedSection}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm text-[#D1D5EB]">
                    {issue.message}
                  </p>
                  <p className="mt-2 text-xs text-[#C4B5FD]">
                    <strong className="font-semibold text-[#A78BFA]">
                      Suggested Fix:
                    </strong>{' '}
                    {issue.suggestion}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actionable Suggestions */}
        {validation.actionableSuggestions.length > 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-[#111426]/85 p-4">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#A78BFA]">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Actionable Suggestions
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[#D1D5EB]">
              {validation.actionableSuggestions.map((suggestion, idx) => (
                <li key={idx}>• {suggestion}</li>
              ))}
            </ul>
          </div>
        )}

        {validation.note && (
          <p className="text-xs text-[#7C81A6]">{validation.note}</p>
        )}
      </CardContent>
    </Card>
  );
}
