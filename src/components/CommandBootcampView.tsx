import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ArrowRight,
  RotateCcw,
  GraduationCap,
  Terminal as TerminalIcon,
  Award,
} from 'lucide-react';
import {
  BOOTCAMP_LESSONS,
  BOOTCAMP_MACHINE,
  BOOTCAMP_SCENARIO_STUB,
  BootcampLesson,
} from '../data/bootcampLessons';
import { executeTerminalCommand, makeLine } from '../engine/terminalEngine';
import { MachineState, TerminalLine } from '../types/game';
import { WindowsTerminal } from './WindowsTerminal';
import { playSoundFx } from '../utils/soundFx';

interface CommandBootcampViewProps {
  onStartShift: () => void;
  onBackToBriefing: () => void;
  soundEnabled: boolean;
}

const BOOTCAMP_STORAGE_KEY = 'faultline_bootcamp_completed_v1';

function buildBootcampBanner(): TerminalLine[] {
  return [
    makeLine('system', `${BOOTCAMP_MACHINE.osName} [Version ${BOOTCAMP_MACHINE.osVersion}]`),
    makeLine('system', '(c) Meridian Freight & Logistics IT Training Lab — Host: WS-LAB-01'),
    makeLine(
      'system',
      'Command Bootcamp: Everything on WS-LAB-01 is healthy. Practice all 10 commands on the right to see normal output.'
    ),
  ];
}

export function CommandBootcampView({
  onStartShift,
  onBackToBriefing,
  soundEnabled,
}: CommandBootcampViewProps) {
  const [machine, setMachine] = useState<MachineState>(() =>
    JSON.parse(JSON.stringify(BOOTCAMP_MACHINE))
  );
  const [lines, setLines] = useState<TerminalLine[]>(() => buildBootcampBanner());
  const [history, setHistory] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamTimersRef = useRef<number[]>([]);

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOTCAMP_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => {
    const firstPending = BOOTCAMP_LESSONS.find((l) => !completedIds.includes(l.id));
    return firstPending ? firstPending.id : BOOTCAMP_LESSONS[0].id;
  });

  useEffect(() => {
    try {
      localStorage.setItem(BOOTCAMP_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  useEffect(() => {
    return () => {
      streamTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const selectedLesson: BootcampLesson =
    BOOTCAMP_LESSONS.find((l) => l.id === selectedLessonId) || BOOTCAMP_LESSONS[0];
  const allComplete = completedIds.length >= BOOTCAMP_LESSONS.length;

  const cancelStream = (appendCancel = false) => {
    if (streamTimersRef.current.length > 0) {
      streamTimersRef.current.forEach((id) => window.clearTimeout(id));
      streamTimersRef.current = [];
    }
    if (isStreaming) {
      setIsStreaming(false);
      if (appendCancel) {
        setLines((curr) => [...curr, makeLine('system', '^C (Command terminated by user)')]);
      }
    }
  };

  const handleRunCommand = (rawCommand: string) => {
    if (isStreaming) return;
    const trimmed = rawCommand.trim();
    const promptLine = makeLine('prompt', `${machine.currentDir}>${rawCommand}`);
    const res = executeTerminalCommand(rawCommand, machine, BOOTCAMP_SCENARIO_STUB, []);

    if (res.commandCategory === 'clear') {
      setLines(buildBootcampBanner());
      return;
    }

    if (res.commandCategory === 'invalid') {
      playSoundFx('error', soundEnabled);
    }

    // Check if the executed command completes any bootcamp lesson
    const matchedLesson = BOOTCAMP_LESSONS.find((l) => l.matchesCommand(trimmed));
    const newlyCompleted = matchedLesson && !completedIds.includes(matchedLesson.id);
    const completionLines: TerminalLine[] = [];

    if (newlyCompleted && matchedLesson) {
      completionLines.push(
        makeLine(
          'clue',
          `[Bootcamp Check Passed] Step ${matchedLesson.step}: ${matchedLesson.commandLabel} — ${matchedLesson.whatToLookFor}`
        )
      );
    }

    const finalize = (extra: TerminalLine[]) => {
      setMachine(res.nextMachine);
      if (trimmed) setHistory((h) => [...h, trimmed]);
      setLines((curr) => [...curr, ...extra]);

      if (newlyCompleted && matchedLesson) {
        playSoundFx('success', soundEnabled);
        setCompletedIds((prev) => {
          const next = Array.from(new Set([...prev, matchedLesson.id]));
          const nextPending = BOOTCAMP_LESSONS.find((l) => !next.includes(l.id));
          if (nextPending) {
            setSelectedLessonId(nextPending.id);
          }
          return next;
        });
      }
    };

    const firstWord = (trimmed.split(/\s+/)[0] || '').toLowerCase();
    const shouldStream =
      (firstWord === 'ping' || firstWord === 'tracert') && res.outputLines.length > 3;

    if (!shouldStream) {
      finalize([promptLine, ...res.outputLines, ...completionLines]);
      return;
    }

    const headerCount = firstWord === 'tracert' ? 4 : 2;
    const headerLines = res.outputLines.slice(0, headerCount);
    const bodyLines = res.outputLines.slice(headerCount);

    setIsStreaming(true);
    setLines((curr) => [...curr, promptLine, ...headerLines]);

    let elapsed = 0;
    const timers: number[] = [];

    bodyLines.forEach((line, idx) => {
      const isReplyOrHop =
        line.text.startsWith('Reply from') ||
        line.text.includes('Request timed out') ||
        /^\s+\d+\s+/.test(line.text);
      elapsed += isReplyOrHop ? 190 : 55;
      const isLast = idx === bodyLines.length - 1;

      const t = window.setTimeout(() => {
        if (isLast) {
          streamTimersRef.current = [];
          setIsStreaming(false);
          finalize([line, ...completionLines]);
        } else {
          setLines((curr) => [...curr, line]);
        }
      }, elapsed);
      timers.push(t);
    });

    streamTimersRef.current = timers;
  };

  const handleResetLab = () => {
    cancelStream(false);
    setMachine(JSON.parse(JSON.stringify(BOOTCAMP_MACHINE)));
    setLines(buildBootcampBanner());
    setHistory([]);
    setCompletedIds([]);
    setSelectedLessonId(BOOTCAMP_LESSONS[0].id);
  };

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6">
      {/* Header Context Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2738] pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-400">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Command Bootcamp</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>WS-LAB-01 (Healthy Baseline)</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-emerald-400">
              {completedIds.length} / {BOOTCAMP_LESSONS.length} Commands Practiced
            </span>
          </div>
          <h1 className="mt-1 font-display text-xl font-bold text-[#F8FAFC]">
            Practice All 10 Core Windows Diagnostic Commands
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetLab}
            className="inline-flex items-center gap-1.5 rounded border border-[#253146] bg-[#111722] px-3 py-1.5 text-xs text-[#94A3B8] transition-colors hover:text-[#E2E8F0] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Lab</span>
          </button>
          <button
            type="button"
            onClick={onBackToBriefing}
            className="rounded border border-[#253146] bg-[#111722] px-3 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:bg-[#192233] whitespace-nowrap cursor-pointer"
          >
            Back to Briefing
          </button>
          <button
            type="button"
            onClick={onStartShift}
            className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#0B0F17] transition-colors hover:bg-amber-400 whitespace-nowrap cursor-pointer"
          >
            <span>Start Monday Shift</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Completion Banner */}
      {allComplete && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <Award className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                Bootcamp Complete — You&apos;ve practiced all 10 Windows diagnostic commands!
              </p>
              <p className="text-xs text-emerald-200/85">
                You now know what healthy output looks like. Ready to diagnose real faults on the Monday helpdesk queue?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartShift}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#06130D] transition-colors hover:bg-emerald-400 whitespace-nowrap cursor-pointer"
          >
            <span>Enter Case 1 Workspace</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Two-Zone Lab Layout */}
      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:min-h-[calc(100vh-175px)]">
        {/* Left: Practice Terminal */}
        <div className="flex flex-col lg:col-span-7">
          <WindowsTerminal
            machine={machine}
            lines={lines}
            commandHistory={history}
            isStreaming={isStreaming}
            onRunCommand={handleRunCommand}
            onCancelStream={() => cancelStream(true)}
            onClearTerminal={() => {
              cancelStream(false);
              setLines(buildBootcampBanner());
            }}
          />
        </div>

        {/* Right: Active Lesson Card + 10-Step Progress Checklist */}
        <aside className="flex h-full min-h-[480px] flex-col overflow-hidden rounded-lg border border-[#232D3F] bg-[#111722] lg:col-span-5">
          {/* Active Selected Lesson Breakdown */}
          <div className="border-b border-[#1E2738] bg-[#0E141F] p-5">
            <div className="flex items-center justify-between gap-2 font-mono text-xs">
              <span className="font-semibold text-amber-400">
                Lesson {selectedLesson.step} of {BOOTCAMP_LESSONS.length} · {selectedLesson.category}
              </span>
              <span
                className={
                  completedIds.includes(selectedLesson.id)
                    ? 'font-semibold text-emerald-400'
                    : 'text-[#94A3B8]'
                }
              >
                {completedIds.includes(selectedLesson.id) ? 'Practiced' : 'To Do'}
              </span>
            </div>

            <h2 className="mt-1.5 font-display text-base font-bold text-[#F8FAFC]">
              {selectedLesson.title}
            </h2>

            <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-[#26354E] bg-[#080B11] px-3 py-2 font-mono text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <TerminalIcon className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="text-[#94A3B8] shrink-0">Type:</span>
                <code className="truncate font-semibold text-amber-300 select-all">
                  {selectedLesson.exampleCommand}
                </code>
              </div>
            </div>

            <div className="mt-3.5 space-y-2.5 text-xs leading-relaxed">
              <div>
                <p className="font-semibold text-[#CBD5E1]">Why it matters</p>
                <p className="mt-0.5 text-[#94A3B8]">{selectedLesson.whyItMatters}</p>
              </div>
              <div>
                <p className="font-semibold text-[#CBD5E1]">What healthy output looks like</p>
                <p className="mt-0.5 text-emerald-300/90">{selectedLesson.whatToLookFor}</p>
              </div>
            </div>
          </div>

          {/* 10-Command Checklist */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#CBD5E1]">All 10 Shift Commands</span>
              <span className="font-mono tabular-nums text-[#64748B]">
                Click any item to study
              </span>
            </div>

            <div className="space-y-1.5">
              {BOOTCAMP_LESSONS.map((lesson) => {
                const done = completedIds.includes(lesson.id);
                const selected = lesson.id === selectedLesson.id;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-500/60 bg-[#172234]'
                        : done
                        ? 'border-emerald-500/30 bg-emerald-500/[0.05] hover:bg-emerald-500/[0.09]'
                        : 'border-[#1E2738] bg-[#0D131D] hover:border-[#2C3A52] hover:bg-[#131B2A]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle
                          className={`h-4 w-4 shrink-0 ${
                            selected ? 'text-amber-400' : 'text-[#475569]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-semibold text-[#F1F5F9]">
                          {lesson.step}. {lesson.commandLabel}
                        </p>
                        <p className="truncate text-[11px] text-[#94A3B8]">{lesson.title}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B] shrink-0">
                      {lesson.category === 'Services & Permissions'
                        ? 'Services'
                        : lesson.category === 'Processes & Ports'
                        ? 'Ports'
                        : lesson.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
