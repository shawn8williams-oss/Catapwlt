import { useEffect, useState } from 'react';
import { Activity, Clock, ShieldCheck, ShieldAlert } from 'lucide-react';
import { ScenarioConfig, ScenarioProgress } from '../types/game';

interface LiveServerTelemetryProps {
  scenario: ScenarioConfig;
  progress: ScenarioProgress;
  allRepairsDone: boolean;
}

const HISTORY_POINTS = 28;

export function LiveServerTelemetry({
  scenario,
  progress,
  allRepairsDone,
}: LiveServerTelemetryProps) {
  const isCase5 = scenario.id === 'case-5';
  const isCase6 = scenario.id === 'case-6';

  const c5ExfilActive =
    isCase5 &&
    progress.machine.netConnections.some((c) =>
      c.foreignAddress.includes('192.168.10.214:8443')
    );

  const c6RelayActive =
    isCase6 &&
    (progress.machine.netConnections.some((c) => c.foreignAddress.includes('203.0.113.47')) ||
      progress.machine.services.find((s) => s.name === 'MaintRelaySvc')?.state === 'RUNNING' ||
      progress.machine.scheduledTasks.some(
        (t) => t.name === 'MeridianNightlyPush' && t.status !== 'Disabled'
      ));

  const threatActive = (isCase5 && c5ExfilActive) || (isCase6 && c6RelayActive);

  // Live outbound Mbps series for Case 5 sparkline
  const [samples, setSamples] = useState<number[]>(() =>
    Array.from({ length: HISTORY_POINTS }, (_, i) =>
      c5ExfilActive ? 83 + ((i * 7) % 8) : 1.4 + ((i * 3) % 10) * 0.1
    )
  );

  // Live countdown to 10:00 AM upload window (28:00 on Case 5, 12:00 on Case 6)
  const [secondsLeft, setSecondsLeft] = useState<number>(isCase6 ? 12 * 60 : 28 * 60);

  useEffect(() => {
    setSecondsLeft(isCase6 ? 12 * 60 : 28 * 60);
  }, [scenario.id, isCase6]);

  useEffect(() => {
    if (!isCase5 && !isCase6) return;

    const interval = window.setInterval(() => {
      if (isCase5) {
        setSamples((prev) => {
          const nextVal = c5ExfilActive
            ? Number((81.5 + Math.random() * 10.5).toFixed(1))
            : Number((1.1 + Math.random() * 1.4).toFixed(1));
          return [...prev.slice(1), nextVal];
        });
      }

      if (!allRepairsDone && threatActive) {
        setSecondsLeft((prev) => (prev > 15 ? prev - 1 : 15));
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isCase5, isCase6, c5ExfilActive, allRepairsDone, threatActive]);

  if (!isCase5 && !isCase6) return null;

  const latestMbps = samples[samples.length - 1] ?? 0;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  // Build SVG polyline path for sparkline (viewBox 240 x 40)
  const sparkWidth = 240;
  const sparkHeight = 36;
  const pointsStr = samples
    .map((val, idx) => {
      const x = (idx / (HISTORY_POINTS - 1)) * sparkWidth;
      const clamped = Math.min(100, Math.max(0, val));
      const y = sparkHeight - (clamped / 100) * (sparkHeight - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section
      aria-label="Live server telemetry monitor"
      className={`mb-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border px-4 py-2.5 ${
        threatActive
          ? 'border-red-500/40 bg-[#171016]'
          : 'border-emerald-500/35 bg-[#0E1916]'
      }`}
    >
      {/* Left: Live Incident Telemetry Summary */}
      <div className="flex items-center gap-3 min-w-0">
        {threatActive ? (
          <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
        ) : (
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs">
            <span className={`font-semibold ${threatActive ? 'text-red-400' : 'text-emerald-400'}`}>
              {isCase5
                ? c5ExfilActive
                  ? 'LIVE ALERT · SRV-FILE01 OUTBOUND SPIKE'
                  : 'CONTAINED · SRV-FILE01 TRAFFIC NOMINAL'
                : c6RelayActive
                ? 'LIVE INCIDENT · DC-CORE-01 PERSISTENCE ACTIVE'
                : 'CONTAINED · ALL 3 PERSISTENCE LAYERS CLEARED'}
            </span>
            <span aria-hidden="true" className="text-[#475569]">·</span>
            <span className="text-[#94A3B8]">
              {isCase5
                ? c5ExfilActive
                  ? 'Sustained stream to 192.168.10.214:8443'
                  : 'MeridianSyncHelper stopped & .214 blocked'
                : c6RelayActive
                ? 'Target relay: 203.0.113.47:443'
                : 'External relay severed prior to 10:00 AM'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Live Bandwidth Sparkline (Case 5) + 10:00 AM Countdown */}
      <div className="flex flex-wrap items-center gap-5 shrink-0">
        {isCase5 && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 font-mono text-xs">
              <Activity
                className={`h-3.5 w-3.5 ${c5ExfilActive ? 'text-red-400' : 'text-emerald-400'}`}
                aria-hidden="true"
              />
              <span className="text-[#94A3B8]">TX:</span>
              <span
                className={`w-[72px] text-right font-semibold tabular-nums ${
                  c5ExfilActive ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {latestMbps.toFixed(1)} Mbps
              </span>
            </div>

            <svg
              viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}
              className="h-9 w-40 rounded border border-[#232D3F] bg-[#080B11] p-0.5"
              role="img"
              aria-label={`Live outbound network throughput graph: ${latestMbps.toFixed(1)} Mbps`}
            >
              <line
                x1="0"
                y1={sparkHeight / 2}
                x2={sparkWidth}
                y2={sparkHeight / 2}
                stroke="#1E2738"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <polyline
                fill="none"
                stroke={c5ExfilActive ? '#EF4444' : '#10B981'}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={pointsStr}
              />
            </svg>
          </div>
        )}

        <div className="flex items-center gap-2 font-mono text-xs">
          <Clock
            className={`h-3.5 w-3.5 ${threatActive ? 'text-amber-400' : 'text-emerald-400'}`}
            aria-hidden="true"
          />
          <span className="text-[#94A3B8]">10:00 AM Upload:</span>
          <span
            className={`font-semibold tabular-nums ${
              allRepairsDone || !threatActive ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {allRepairsDone || !threatActive ? 'ABORTED' : `T-${mins}:${secs}`}
          </span>
        </div>
      </div>
    </section>
  );
}
