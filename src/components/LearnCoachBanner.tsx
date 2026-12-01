import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Terminal,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Circle,
  Play,
  X,
} from 'lucide-react';
import { DeckTab, ScenarioConfig, ScenarioProgress } from '../types/game';
import {
  CommandEvaluationFeedback,
  CommandHintOption,
  REQUIRED_LEARN_COMMANDS,
  REQUIRED_LEARN_QUESTIONS,
  SCENARIO_COMMAND_HINTS,
  SCENARIO_VERIFICATION_HINTS,
  getLearnCoachStep,
} from '../data/learnCoach';

interface LearnCoachBannerProps {
  scenario: ScenarioConfig;
  progress: ScenarioProgress;
  activeTab: DeckTab;
  askedQuestionIds: string[];
  correctCommandCount: number;
  lastCommandFeedback: CommandEvaluationFeedback | null;
  commandHintsOpen: boolean;
  onToggleCommandHints: (open: boolean) => void;
  onHintPicked?: (hintId: string) => void;
  onDismissFeedback: () => void;
  onRunSuggestedCommand: (command: string) => void;
  onSwitchTab: (tab: DeckTab) => void;
  onSwitchToStandard: () => void;
}

export function LearnCoachBanner({
  scenario,
  progress,
  activeTab,
  askedQuestionIds,
  correctCommandCount,
  lastCommandFeedback,
  commandHintsOpen,
  onToggleCommandHints,
  onHintPicked,
  onDismissFeedback,
  onRunSuggestedCommand,
  onSwitchTab,
  onSwitchToStandard,
}: LearnCoachBannerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [pickedHintIds, setPickedHintIds] = useState<string[]>([]);
  const [selectedHintFeedback, setSelectedHintFeedback] =
    useState<CommandEvaluationFeedback | null>(null);

  // Reset picked hint state when switching scenarios
  useEffect(() => {
    setPickedHintIds([]);
    setSelectedHintFeedback(null);
  }, [scenario.id]);

  // If the student runs a command manually in the terminal, surface that live feedback
  useEffect(() => {
    if (lastCommandFeedback) {
      setSelectedHintFeedback(lastCommandFeedback);
    }
  }, [lastCommandFeedback]);

  const step = getLearnCoachStep(
    scenario,
    progress,
    activeTab,
    askedQuestionIds,
    correctCommandCount
  );
  if (!step) return null;

  const allRepairsDone = scenario.requiredRepairIds.every((id) =>
    progress.completedRepairIds.includes(id)
  );
  const allVerified = progress.verifiedCheckIds.length >= scenario.verifications.length;
  const showGateProgress = !progress.hypothesisSolved && !allRepairsDone;
  const showVerificationHints = allRepairsDone && !allVerified;

  const activeHints: CommandHintOption[] = showVerificationHints
    ? SCENARIO_VERIFICATION_HINTS[scenario.id] || []
    : showGateProgress
    ? SCENARIO_COMMAND_HINTS[scenario.id] || []
    : [];

  const questionsDone = askedQuestionIds.length >= REQUIRED_LEARN_QUESTIONS;
  const commandsDone = correctCommandCount >= REQUIRED_LEARN_COMMANDS;

  // Compact vertical padding once user is actively typing so 1366x768 classroom laptops keep maximum terminal room
  const isCompact =
    !commandHintsOpen && !selectedHintFeedback && progress.commandHistory.length > 0;

  const isHintAlreadyExecuted = (opt: CommandHintOption) =>
    progress.commandHistory.some((cmd) => opt.matchesExecuted(cmd));

  const handlePickHint = (opt: CommandHintOption) => {
    const isFirstPick = !pickedHintIds.includes(opt.id);
    setPickedHintIds((prev) => Array.from(new Set([...prev, opt.id])));
    if (isFirstPick && onHintPicked) {
      onHintPicked(opt.id);
    }
    const alreadyRan = !showVerificationHints && isHintAlreadyExecuted(opt);
    setSelectedHintFeedback({
      command: opt.command,
      isRight: opt.isRight,
      whatItDoes: opt.whatItDoes,
      whyForScenario: opt.whyForScenario,
      canRunInTerminal: opt.isRight && !alreadyRan,
      alreadyExecuted: alreadyRan,
    });
  };

  return (
    <section
      aria-label="Learn as you play guide"
      className={`mb-3 rounded-lg border border-sky-500/35 bg-[#101929] px-4 ${
        isCompact ? 'py-2' : 'py-2.5'
      }`}
    >
      {/* Top Row: Phase + Gate Progress + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <BookOpen className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold text-sky-400 whitespace-nowrap">
            Learn as you play
          </span>
          <span aria-hidden="true" className="text-[#475569]">·</span>
          <span className="font-mono text-xs text-amber-300 whitespace-nowrap">
            {step.phase}
          </span>

          {showGateProgress && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-[#475569]">·</span>
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                <span
                  className={`inline-flex items-center gap-1 ${
                    questionsDone ? 'text-emerald-400' : 'text-[#94A3B8]'
                  }`}
                >
                  {questionsDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    Questions {Math.min(askedQuestionIds.length, REQUIRED_LEARN_QUESTIONS)}/
                    {REQUIRED_LEARN_QUESTIONS}
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    commandsDone ? 'text-emerald-400' : 'text-[#94A3B8]'
                  }`}
                >
                  {commandsDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    Correct Commands {Math.min(correctCommandCount, REQUIRED_LEARN_COMMANDS)}/
                    {REQUIRED_LEARN_COMMANDS}
                  </span>
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onSwitchToStandard}
            className="text-xs text-[#94A3B8] transition-colors hover:text-[#E2E8F0] whitespace-nowrap cursor-pointer"
            title="Switch to Standard mode (hides guided coach and unlocks Diagnose & Fix anytime)"
          >
            Switch to Standard
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 rounded border border-[#25344D] bg-[#0C1320] px-2 py-1 text-xs text-[#CBD5E1] transition-colors hover:text-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            {collapsed ? (
              <>
                <span>Show Coach</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Hide</span>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className={`${isCompact ? 'mt-2 pt-2' : 'mt-2.5 pt-2.5'} space-y-2.5 border-t border-[#1D2B42]`}>
          {/* Main Coach Prompt Row */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">{step.headline}</p>
              <p className="max-w-4xl text-xs leading-relaxed text-[#CBD5E1]">{step.why}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeHints.length > 0 && (
                <button
                  type="button"
                  onClick={() => onToggleCommandHints(!commandHintsOpen)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    commandHintsOpen
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : step.showCommandHintsCta || showVerificationHints
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                      : 'border-[#2B3D5B] bg-[#0C1320] text-[#CBD5E1] hover:border-amber-500/40 hover:text-amber-300'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {commandHintsOpen
                      ? 'Hide Hints'
                      : showVerificationHints
                      ? 'Verification Hints'
                      : 'Command Hints'}
                  </span>
                </button>
              )}

              {step.actionTab && step.actionLabel && (
                <button
                  type="button"
                  onClick={() => onSwitchTab(step.actionTab!)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-[#06111F] transition-colors hover:bg-sky-400 whitespace-nowrap cursor-pointer"
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive "Try one of these" Command / Verification Hints Picker */}
          {commandHintsOpen && activeHints.length > 0 && (
            <div className="rounded-md border border-[#24344F] bg-[#0B1220] p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-[#F8FAFC]">
                  {showVerificationHints
                    ? 'Verify your fix — try one of these commands to prove recovery (some fit, some don’t):'
                    : 'Stuck? Try one of these commands — some fit this ticket and some don’t:'}
                </p>
                <span className="font-mono text-[11px] text-[#64748B]">
                  Pick one to see what it does &amp; why it fits (or doesn&apos;t)
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                {activeHints.map((opt) => {
                  const picked = pickedHintIds.includes(opt.id);
                  const executed = !showVerificationHints && isHintAlreadyExecuted(opt);
                  const isSelected = selectedHintFeedback?.command === opt.command;

                  let btnClass =
                    'border-[#263652] bg-[#121C2E] text-[#E2E8F0] hover:border-amber-400/60 hover:bg-[#17243B]';
                  if (executed && opt.isRight) {
                    btnClass = 'border-emerald-500/55 bg-emerald-500/15 text-emerald-200';
                  } else if (picked && opt.isRight) {
                    btnClass = 'border-emerald-500/45 bg-emerald-500/10 text-emerald-300';
                  } else if (picked && !opt.isRight) {
                    btnClass = 'border-red-500/45 bg-red-500/10 text-red-300';
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePickHint(opt)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors cursor-pointer ${btnClass} ${
                        isSelected ? 'ring-1 ring-amber-400/70' : ''
                      }`}
                    >
                      {executed && opt.isRight ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : picked && opt.isRight ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : picked && !opt.isRight ? (
                        <XCircle className="h-3.5 w-3.5 text-red-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <Terminal className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                      )}
                      <span>{opt.command}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Educational Feedback Box (Triggered by Picking a Hint OR Typing Manually) */}
          {selectedHintFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-md border p-3 text-xs leading-relaxed ${
                selectedHintFeedback.isRight
                  ? 'border-emerald-500/40 bg-emerald-500/[0.08] text-[#E2E8F0]'
                  : 'border-red-500/40 bg-red-500/[0.08] text-[#E2E8F0]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  {selectedHintFeedback.isRight ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded bg-[#080D16] px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                        {selectedHintFeedback.command}
                      </code>
                      <span
                        className={`font-semibold ${
                          selectedHintFeedback.isRight ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {selectedHintFeedback.isRight
                          ? selectedHintFeedback.alreadyExecuted
                            ? 'Right command for this scenario (Executed!)'
                            : 'Right command for this scenario'
                          : 'Wrong command for this scenario'}
                      </span>
                    </div>
                    <p className="text-[#CBD5E1]">
                      <strong className="text-[#F8FAFC]">What it does:</strong>{' '}
                      {selectedHintFeedback.whatItDoes}
                    </p>
                    <p className="text-[#CBD5E1]">
                      <strong className="text-[#F8FAFC]">Why here:</strong>{' '}
                      {selectedHintFeedback.whyForScenario}
                    </p>

                    {selectedHintFeedback.isRight && selectedHintFeedback.canRunInTerminal && (
                      <div className="pt-1 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            const cmdToRun = selectedHintFeedback.command;
                            onRunSuggestedCommand(cmdToRun);
                            setSelectedHintFeedback((prev) =>
                              prev
                                ? { ...prev, canRunInTerminal: false, alreadyExecuted: true }
                                : null
                            );
                          }}
                          className="inline-flex items-center gap-1.5 rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-[#06130D] transition-colors hover:bg-emerald-400 cursor-pointer"
                        >
                          <Play className="h-3 w-3" aria-hidden="true" />
                          <span>Run in Terminal</span>
                        </button>
                        <span className="text-[11px] text-[#94A3B8]">
                          or type <code className="font-mono text-amber-300">{selectedHintFeedback.command}</code> manually in the Command Prompt
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedHintFeedback(null);
                    onDismissFeedback();
                  }}
                  aria-label="Dismiss command explanation"
                  className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#1D2B42] hover:text-[#F8FAFC] cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
