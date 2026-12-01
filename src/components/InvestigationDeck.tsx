import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  AlertTriangle,
  HelpCircle,
  ChevronRight,
  Lock,
  Wrench,
  ShieldCheck,
  MessageSquare,
  Send,
} from 'lucide-react';
import { DeckTab, ScenarioConfig, ScenarioProgress } from '../types/game';
import { ColleagueMessage } from '../data/colleagueMessages';
import { ChatBubble, ScenarioChatConfig } from '../data/customerChat';

import {
  REQUIRED_LEARN_COMMANDS,
  REQUIRED_LEARN_QUESTIONS,
} from '../data/learnCoach';

interface InvestigationDeckProps {
  scenario: ScenarioConfig;
  progress: ScenarioProgress;
  messages: ColleagueMessage[];
  chatConfig?: ScenarioChatConfig;
  chatBubbles: ChatBubble[];
  askedQuestionIds: string[];
  isCustomerTyping: boolean;
  onAskQuestion: (questionId: string) => void;
  isLearnMode?: boolean;
  correctCommandCount?: number;
  onOpenCommandHints?: () => void;
  activeTab: DeckTab;
  onTabChange: (tab: DeckTab) => void;
  onSelectHypothesis: (hypothesisId: string) => void;
  onApplyRepair: (repairId: string) => void;
  onRevealHint: (level: 1 | 2 | 3) => void;
  onNotesChange: (notes: string) => void;
  onCompleteCase: () => void;
  onOpenDebrief: () => void;
}

export function InvestigationDeck({
  scenario,
  progress,
  messages,
  chatConfig,
  chatBubbles,
  askedQuestionIds,
  isCustomerTyping,
  onAskQuestion,
  isLearnMode = false,
  correctCommandCount = 0,
  onOpenCommandHints,
  activeTab,
  onTabChange,
  onSelectHypothesis,
  onApplyRepair,
  onRevealHint,
  onNotesChange,
  onCompleteCase,
  onOpenDebrief,
}: InvestigationDeckProps) {
  const [lastHypothesisFeedback, setLastHypothesisFeedback] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const [lastRepairFeedback, setLastRepairFeedback] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'ticket') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [chatBubbles.length, isCustomerTyping, activeTab]);

  const discoveredCount = progress.discoveredEvidenceIds.length;
  const totalEvidence = scenario.evidence.length;
  const allRepairsDone = scenario.requiredRepairIds.every((id) =>
    progress.completedRepairIds.includes(id)
  );
  const verifiedCount = progress.verifiedCheckIds.length;
  const totalVerifications = scenario.verifications.length;
  const allVerified = verifiedCount >= totalVerifications;

  const isMultiStage = scenario.requiredRepairIds.length > 1;
  const stageGroups = isMultiStage
    ? Array.from(new Set(scenario.repairs.map((r) => r.stageId || 'default'))).map((stageId) => ({
        stageId,
        label: scenario.repairs.find((r) => r.stageId === stageId)?.stageLabel || 'Remediation',
        items: scenario.repairs.filter((r) => r.stageId === stageId),
      }))
    : [{ stageId: 'single', label: 'Select Appropriate Technical Fix', items: scenario.repairs }];

  const handleHypothesisClick = (hypId: string) => {
    const hyp = scenario.hypotheses.find((h) => h.id === hypId);
    if (!hyp) return;
    setLastHypothesisFeedback({ isCorrect: hyp.isCorrect, message: hyp.feedback });
    onSelectHypothesis(hypId);
  };

  const handleRepairClick = (repId: string) => {
    const rep = scenario.repairs.find((r) => r.id === repId);
    if (!rep) return;
    setLastRepairFeedback({ isCorrect: rep.isCorrect, message: rep.feedback });
    onApplyRepair(repId);
  };

  const remainingQuestions = chatConfig
    ? chatConfig.questions.filter((q) => !askedQuestionIds.includes(q.id))
    : [];

  const learnQuestionsMet = askedQuestionIds.length >= REQUIRED_LEARN_QUESTIONS;
  const learnCommandsMet = correctCommandCount >= REQUIRED_LEARN_COMMANDS;
  const learnGateLocked =
    isLearnMode &&
    !progress.hypothesisSolved &&
    !allRepairsDone &&
    (!learnQuestionsMet || !learnCommandsMet);

  // Only show mid-case colleague updates not already covered in opening chat
  const teamUpdates = messages.filter((m) => m.trigger !== 'start');

  const tabs: { id: DeckTab; label: string }[] = [
    { id: 'ticket', label: 'Ticket & Chat' },
    { id: 'evidence', label: `Evidence (${discoveredCount}/${totalEvidence})` },
    { id: 'diagnose', label: 'Diagnose & Fix' },
    { id: 'hints', label: `Hints (${progress.revealedHintLevels.length}/3)` },
  ];

  return (
    <aside className="flex h-full min-h-[420px] lg:min-h-[450px] flex-col overflow-hidden rounded-lg border border-[#232D3F] bg-[#111722]">
      {/* Segmented Interactive Tab Bar */}
      <div className="border-b border-[#1E2738] bg-[#0E141F] p-2">
        <div className="grid grid-cols-4 gap-1 rounded-md bg-[#090D14] p-1" role="tablist">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`rounded px-2 py-1.5 text-xs font-medium transition-colors truncate whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1D2739] text-amber-400'
                    : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Deck Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {/* ================= TICKET & LIVE CHAT TAB ================= */}
        {activeTab === 'ticket' && (
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#94A3B8]">
                <span className="font-semibold text-amber-400">{scenario.ticket.id}</span>
                <span aria-hidden="true">·</span>
                <span>{scenario.ticket.reportedAt}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    scenario.ticket.priority === 'Critical'
                      ? 'text-red-400 font-semibold'
                      : scenario.ticket.priority === 'High'
                      ? 'text-amber-300 font-medium'
                      : 'text-[#CBD5E1]'
                  }
                >
                  Priority: {scenario.ticket.priority}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-lg font-bold text-[#F8FAFC]">
                {scenario.ticket.subject}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 border-y border-[#1E2738] py-3 text-xs">
              <div>
                <p className="text-[#64748B]">Reported By</p>
                <p className="mt-0.5 font-medium text-[#E2E8F0]">{scenario.ticket.reporterName}</p>
                <p className="text-[#94A3B8]">{scenario.ticket.reporterRole}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Target Machine</p>
                <p className="mt-0.5 font-mono font-medium text-[#E2E8F0]">{scenario.ticket.workstation}</p>
                <p className="font-mono text-[#94A3B8]">{scenario.ticket.reporterAccount}</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-[#94A3B8]">
                Ticket Summary
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                &ldquo;{scenario.ticket.description}&rdquo;
              </p>
              <ul className="mt-2 space-y-1 text-xs text-[#94A3B8]">
                {scenario.ticket.observedSymptoms.map((symptom, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                    <span>{symptom}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Live Helpdesk Chat with Customer */}
            {chatConfig && (
              <div className="border-t border-[#1E2738] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#E2E8F0]">
                    <MessageSquare className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>Live Helpdesk Chat · {chatConfig.customerName}</span>
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                    {askedQuestionIds.length}/{chatConfig.questions.length} asked
                  </span>
                </div>

                {/* Chat Transcript */}
                <div className="mt-2.5 max-h-[250px] space-y-2.5 overflow-y-auto rounded-md border border-[#1E2738] bg-[#090D14] p-3">
                  {chatBubbles.map((bubble) => (
                    <div
                      key={bubble.id}
                      className={`flex flex-col ${
                        bubble.isTechnician ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-md px-3 py-2 text-xs leading-relaxed ${
                          bubble.isTechnician
                            ? 'border border-amber-500/35 bg-amber-500/10 text-[#F8FAFC]'
                            : bubble.isColleague
                            ? 'border border-sky-500/35 bg-sky-500/10 text-[#E2E8F0]'
                            : 'border border-[#222D40] bg-[#121926] text-[#CBD5E1]'
                        }`}
                      >
                        <div className="mb-1 flex items-baseline justify-between gap-3 text-[11px]">
                          <span
                            className={`font-semibold ${
                              bubble.isTechnician
                                ? 'text-amber-300'
                                : bubble.isColleague
                                ? 'text-sky-300'
                                : 'text-[#F1F5F9]'
                            }`}
                          >
                            {bubble.sender}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-[#64748B]">
                            {bubble.time}
                          </span>
                        </div>
                        <p>{bubble.text}</p>
                      </div>
                    </div>
                  ))}

                  {isCustomerTyping && (
                    <div className="flex items-center gap-2 px-1 py-1 font-mono text-[11px] text-amber-300">
                      <span>{chatConfig.customerName} is typing…</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Clickable Diagnostic Questions */}
                {remainingQuestions.length > 0 ? (
                  <div className="mt-3">
                    <p className="mb-1.5 text-[11px] font-medium text-[#94A3B8]">
                      Ask {chatConfig.customerName.split(' ')[0]} a follow-up question to uncover clues:
                    </p>
                    <div className="space-y-1.5">
                      {remainingQuestions.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          disabled={isCustomerTyping}
                          onClick={() => onAskQuestion(q.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-md border border-[#253146] bg-[#141C2A] px-3 py-2 text-left text-xs text-[#E2E8F0] transition-colors hover:border-amber-500/60 hover:bg-[#192334] disabled:opacity-50 cursor-pointer"
                        >
                          <span>{q.label}</span>
                          <Send className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 font-mono text-[11px] text-[#64748B]">
                    All triage questions asked. Use the terminal on the left to verify the technical cause.
                  </p>
                )}
              </div>
            )}

            {/* Mid-Case Colleague / Escalation Alerts */}
            {teamUpdates.length > 0 && (
              <div className="border-t border-[#1E2738] pt-4">
                <h3 className="text-xs font-semibold tracking-wide text-sky-300">
                  Team &amp; Operations Updates ({teamUpdates.length})
                </h3>
                <div className="mt-2 space-y-2">
                  {teamUpdates.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-md border border-sky-500/25 bg-[#0D1522] p-3"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#F1F5F9]">
                          {msg.sender}{' '}
                          <span className="font-normal text-[#64748B]">· {msg.role}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-[#64748B] shrink-0">
                          {msg.time}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">{msg.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-[#1E2738] pt-3.5">
              {learnGateLocked ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#94A3B8]">
                    Learn Mode checklist:{' '}
                    <span className={learnQuestionsMet ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                      {Math.min(askedQuestionIds.length, REQUIRED_LEARN_QUESTIONS)}/{REQUIRED_LEARN_QUESTIONS} questions
                    </span>{' '}
                    ·{' '}
                    <span className={learnCommandsMet ? 'text-emerald-400 font-medium' : 'text-amber-300 font-medium'}>
                      {Math.min(correctCommandCount, REQUIRED_LEARN_COMMANDS)}/{REQUIRED_LEARN_COMMANDS} commands
                    </span>
                  </span>
                  {onOpenCommandHints && !learnCommandsMet && (
                    <button
                      type="button"
                      onClick={onOpenCommandHints}
                      className="font-semibold text-sky-400 transition-colors hover:text-sky-300 cursor-pointer"
                    >
                      Need command ideas? Open Command Hints
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onTabChange('diagnose')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition-colors hover:text-emerald-300 cursor-pointer"
                >
                  <span>
                    {isLearnMode
                      ? 'Ready! Proceed to Diagnose & Fix'
                      : 'Proceed to Diagnose & Fix when ready'}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= EVIDENCE TAB ================= */}
        {activeTab === 'evidence' && (
          <div className="space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                  Gathered Evidence
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Run diagnostic commands in the terminal to uncover technical facts.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums text-amber-400">
                {discoveredCount} / {totalEvidence}
              </span>
            </div>

            <div className="space-y-3">
              {scenario.evidence.map((ev) => {
                const found = progress.discoveredEvidenceIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-md border p-3.5 transition-colors ${
                      found
                        ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
                        : 'border-[#1E2738] bg-[#0D131D]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        {found ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" aria-hidden="true" />
                        )}
                        <div>
                          <p className={`text-sm font-semibold ${found ? 'text-[#F1F5F9]' : 'text-[#64748B]'}`}>
                            {found ? ev.title : `Undiscovered ${ev.category} Finding`}
                          </p>
                          <p className={`mt-1 text-xs leading-relaxed ${found ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
                            {found
                              ? ev.summary
                              : 'Inspect this system area using terminal diagnostic commands to log evidence.'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[#64748B] shrink-0">
                        {found ? 'Logged' : 'Pending'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Technician Notes */}
            <div className="border-t border-[#1E2738] pt-4">
              <label htmlFor="tech-notes" className="block text-xs font-semibold text-[#CBD5E1]">
                Technician Scratchpad (Saved Automatically)
              </label>
              <textarea
                id="tech-notes"
                rows={4}
                value={progress.notes}
                onChange={(e) => onNotesChange(e.target.value)}
                placeholder="Jot down IP addresses, MACs, PIDs, usernames, or hypotheses as you investigate..."
                className="mt-2 w-full rounded-md border border-[#232D3F] bg-[#080B11] p-3 font-mono text-xs leading-relaxed text-[#E2E8F0] placeholder-[#475569] focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* ================= DIAGNOSE & FIX TAB ================= */}
        {activeTab === 'diagnose' && (
          <div className="space-y-6">
            {/* Step 1: Form Hypothesis */}
            <section>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                  Step 1. Form &amp; Test Your Hypothesis
                </h2>
                <span className={`font-mono text-xs ${progress.hypothesisSolved ? 'text-emerald-400' : 'text-[#94A3B8]'}`}>
                  {progress.hypothesisSolved ? 'Confirmed' : 'Pending'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Based on your terminal findings ({discoveredCount}/{totalEvidence} evidence logged), select the root cause supported by the data.
              </p>

              {learnGateLocked ? (
                <div className="mt-3 rounded-md border border-sky-500/40 bg-sky-500/[0.08] p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[#F8FAFC]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">
                        Complete your Learn Mode triage before diagnosing
                      </p>
                      <p className="mt-0.5 text-[#CBD5E1]">
                        Ask at least {REQUIRED_LEARN_QUESTIONS} user questions and run at least{' '}
                        {REQUIRED_LEARN_COMMANDS} relevant Windows commands in the terminal so your diagnosis is backed by real data.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pl-6 font-mono text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          learnQuestionsMet ? 'text-emerald-400' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {learnQuestionsMet ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          User chat questions ({Math.min(askedQuestionIds.length, REQUIRED_LEARN_QUESTIONS)}/{REQUIRED_LEARN_QUESTIONS})
                        </span>
                      </span>
                      {!learnQuestionsMet && (
                        <button
                          type="button"
                          onClick={() => onTabChange('ticket')}
                          className="font-sans text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                        >
                          Open Chat →
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          learnCommandsMet ? 'text-emerald-400' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {learnCommandsMet ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          Relevant terminal commands ({Math.min(correctCommandCount, REQUIRED_LEARN_COMMANDS)}/{REQUIRED_LEARN_COMMANDS})
                        </span>
                      </span>
                      {!learnCommandsMet && onOpenCommandHints && (
                        <button
                          type="button"
                          onClick={onOpenCommandHints}
                          className="font-sans text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          Command Hints →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                discoveredCount < 2 &&
                !progress.hypothesisSolved && (
                  <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>
                      Tip: Gather at least 2 pieces of terminal evidence before selecting a diagnosis. Blind guessing deducts accuracy marks.
                    </span>
                  </div>
                )
              )}

              <div className="mt-3 space-y-2.5">
                {scenario.hypotheses.map((hyp) => {
                  const wasWrong = progress.wrongHypothesisIds.includes(hyp.id);
                  const isSolvedCorrect = progress.hypothesisSolved && hyp.isCorrect;
                  const isDisabled = progress.hypothesisSolved || learnGateLocked;

                  return (
                    <button
                      key={hyp.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleHypothesisClick(hyp.id)}
                      className={`w-full rounded-md border p-3 text-left transition-colors ${
                        isSolvedCorrect
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : wasWrong
                          ? 'border-red-500/35 bg-red-500/[0.06] opacity-75'
                          : isDisabled
                          ? 'border-[#1C2434] bg-[#0D131D] opacity-45 cursor-not-allowed'
                          : 'border-[#253146] bg-[#141C2A] hover:border-amber-500/60 hover:bg-[#192334] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F1F5F9]">{hyp.title}</span>
                        {isSolvedCorrect && (
                          <span className="font-mono text-[11px] font-semibold text-emerald-400 shrink-0">
                            Confirmed
                          </span>
                        )}
                        {wasWrong && !isSolvedCorrect && (
                          <span className="font-mono text-[11px] text-red-400 shrink-0">
                            Ruled Out
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">{hyp.explanation}</p>
                    </button>
                  );
                })}
              </div>

              {lastHypothesisFeedback && (
                <div
                  className={`mt-3 rounded-md border p-3 text-xs leading-relaxed ${
                    lastHypothesisFeedback.isCorrect
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/40 bg-red-500/10 text-red-200'
                  }`}
                >
                  {lastHypothesisFeedback.message}
                </div>
              )}
            </section>

            {/* Step 2: Apply Technical Remediation */}
            <section className="border-t border-[#1E2738] pt-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                  Step 2. Apply Technical Remediation
                </h2>
                <span className={`font-mono text-xs ${allRepairsDone ? 'text-emerald-400' : 'text-[#94A3B8]'}`}>
                  {allRepairsDone
                    ? 'Applied'
                    : isMultiStage
                    ? `${progress.completedRepairIds.length}/${scenario.requiredRepairIds.length} Stages`
                    : 'Waiting'}
                </span>
              </div>

              {!progress.hypothesisSolved && !allRepairsDone ? (
                <div className="mt-2.5 flex items-center gap-2 rounded-md border border-[#1E2738] bg-[#0D131D] p-3 text-xs text-[#64748B]">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Confirm your root-cause hypothesis above (or execute the repair command directly in the terminal).
                  </span>
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  <p className="text-xs text-[#94A3B8]">
                    Select the proper fix below, or run its Windows command directly inside the terminal.
                  </p>

                  {isLearnMode && !allRepairsDone && (
                    <div className="rounded-md border border-sky-500/30 bg-sky-500/[0.06] px-3 py-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                      <strong className="text-sky-300">Safety Check:</strong> Compare each option&apos;s{' '}
                      <code className="font-mono text-[11px] text-amber-300">CLI</code> command against your evidence before applying. The wrong fix on a live host can knock out healthy services—or try typing the repair command straight into the terminal!
                    </div>
                  )}

                  {stageGroups.map((group) => {
                    const stageCorrectId = group.items.find((i) => i.isCorrect)?.id;
                    const stageDone = stageCorrectId ? progress.completedRepairIds.includes(stageCorrectId) : false;

                    return (
                      <div key={group.stageId} className="space-y-2">
                        {isMultiStage && (
                          <div className="flex items-center justify-between text-xs font-semibold text-amber-400">
                            <span>{group.label}</span>
                            <span className="font-mono text-[11px] text-[#94A3B8]">
                              {stageDone ? 'Contained' : 'Action Required'}
                            </span>
                          </div>
                        )}
                        {group.items.map((rep) => {
                          const done = progress.completedRepairIds.includes(rep.id);
                          const failed = progress.wrongRepairIds.includes(rep.id);
                          return (
                            <button
                              key={rep.id}
                              type="button"
                              disabled={stageDone || done}
                              onClick={() => handleRepairClick(rep.id)}
                              className={`w-full rounded-md border p-3 text-left transition-colors ${
                                done
                                  ? 'border-emerald-500/50 bg-emerald-500/10'
                                  : failed
                                  ? 'border-red-500/35 bg-red-500/[0.06] opacity-75'
                                  : stageDone
                                  ? 'border-[#1C2434] bg-[#0D131D] opacity-45'
                                  : 'border-[#253146] bg-[#141C2A] hover:border-amber-500/60 hover:bg-[#192334] cursor-pointer'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
                                  <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                                  <span>{rep.title}</span>
                                </span>
                                {done && (
                                  <span className="font-mono text-[11px] font-semibold text-emerald-400 shrink-0">
                                    Applied
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-[#94A3B8]">{rep.description}</p>
                              <p className="mt-1.5 font-mono text-[11px] text-[#64748B] truncate">
                                CLI: {rep.commandEquivalent}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}

                  {lastRepairFeedback && (
                    <div
                      className={`rounded-md border p-3 text-xs leading-relaxed ${
                        lastRepairFeedback.isCorrect
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : 'border-red-500/40 bg-red-500/10 text-red-200'
                      }`}
                    >
                      {!lastRepairFeedback.isCorrect && isLearnMode && (
                        <p className="mb-1 font-semibold text-red-300">
                          Why that repair would fail or cause downtime:
                        </p>
                      )}
                      <p>{lastRepairFeedback.message}</p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Step 3: Post-Fix Verification (Bonus Points!) */}
            <section className="border-t border-[#1E2738] pt-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                  Step 3. Post-Fix Verification (+150 Bonus)
                </h2>
                <span className={`font-mono text-xs tabular-nums ${allVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {verifiedCount}/{totalVerifications} Verified
                </span>
              </div>

              {!allRepairsDone ? (
                <p className="mt-2 text-xs text-[#64748B]">
                  Apply the fix first, then run diagnostic commands in the terminal to prove the system has recovered.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs leading-relaxed text-[#CBD5E1]">
                    Never close a ticket on faith! Run verification commands in the terminal now to prove the repair succeeded:
                  </p>
                  {scenario.verifications.map((ver) => {
                    const checked = progress.verifiedCheckIds.includes(ver.id);
                    return (
                      <div
                        key={ver.id}
                        className={`flex items-start gap-2.5 rounded-md border p-3 ${
                          checked
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : 'border-[#253146] bg-[#0D131D]'
                        }`}
                      >
                        {checked ? (
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/60" aria-hidden="true" />
                        )}
                        <div>
                          <p className={`text-xs font-semibold ${checked ? 'text-emerald-300' : 'text-[#F1F5F9]'}`}>
                            {ver.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">{ver.description}</p>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-2">
                    {progress.status === 'solved' ? (
                      <button
                        type="button"
                        onClick={onOpenDebrief}
                        className="w-full rounded-md bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-[#06130D] transition-colors hover:bg-emerald-400 cursor-pointer"
                      >
                        View Diagnostic Debrief Report
                      </button>
                    ) : !progress.hypothesisSolved ? (
                      <div className="rounded-md border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                        Repair applied via terminal! Confirm your root-cause hypothesis in <strong>Step 1</strong> above before closing the ticket so you receive full diagnosis marks.
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={onCompleteCase}
                        className={`w-full rounded-md px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          allVerified
                            ? 'bg-emerald-500 text-[#06130D] hover:bg-emerald-400'
                            : 'bg-amber-500 text-[#0B0F17] hover:bg-amber-400'
                        }`}
                      >
                        {allVerified
                          ? 'Close Ticket & Open Diagnostic Debrief (Full Verification Bonus)'
                          : 'Close Ticket Without Full Verification (Forfeits Remaining Bonus)'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= HINTS TAB ================= */}
        {activeTab === 'hints' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                Three-Tier Diagnostic Hints
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                Hints unlock progressively and deduct points from your final case score. Try forming your own test in the terminal first.
              </p>
            </div>

            <div className="space-y-3">
              {scenario.hints.map((hint) => {
                const isRevealed = progress.revealedHintLevels.includes(hint.level);
                const prevRevealed =
                  hint.level === 1 || progress.revealedHintLevels.includes(hint.level - 1);

                return (
                  <div
                    key={hint.level}
                    className={`rounded-md border p-4 ${
                      isRevealed
                        ? 'border-amber-500/35 bg-amber-500/[0.06]'
                        : 'border-[#1E2738] bg-[#0D131D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
                        <HelpCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        <span>
                          Tier {hint.level}: {hint.title}
                        </span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-amber-400">
                        -{hint.cost} pts
                      </span>
                    </div>

                    {isRevealed ? (
                      <p className="mt-2.5 text-xs leading-relaxed text-[#E2E8F0]">{hint.text}</p>
                    ) : (
                      <div className="mt-3">
                        <button
                          type="button"
                          disabled={!prevRevealed}
                          onClick={() => onRevealHint(hint.level)}
                          className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                            prevRevealed
                              ? 'bg-[#1D2739] text-amber-400 hover:bg-[#26344B] cursor-pointer'
                              : 'bg-[#131926] text-[#475569] cursor-not-allowed'
                          }`}
                        >
                          {prevRevealed
                            ? `Unlock Tier ${hint.level} Hint (-${hint.cost} pts)`
                            : `Unlock Tier ${hint.level - 1} First`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
