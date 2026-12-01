import { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  FileText,
  ChevronLeft,
  ChevronRight,
  Network,
  MessageSquare,
  X,
  HelpCircle,
  Lightbulb,
  Terminal as TerminalIcon,
  Volume2,
  VolumeX,
  BookOpen,
  Shield,
} from 'lucide-react';
import { SCENARIOS } from './data/scenarios';
import { DEMO_SCENARIO } from './data/demoScenario';
import { ColleagueMessage, getUnlockedMessages } from './data/colleagueMessages';
import { ChatBubble, SCENARIO_CHATS } from './data/customerChat';
import {
  CommandEvaluationFeedback,
  countCorrectLearnCommands,
  evaluateManualCommandForLearn,
  getTerminalHighlightAnnotation,
} from './data/learnCoach';
import {
  ActiveView,
  DeckTab,
  DifficultyMode,
  ScenarioConfig,
  ScenarioProgress,
  TerminalLine,
} from './types/game';
import {
  applyMachineRepair,
  executeTerminalCommand,
  makeLine,
} from './engine/terminalEngine';
import { detectNearMissCommand } from './engine/commandAssist';
import { calculateScenarioScore } from './engine/scoring';
import { playSoundFx } from './utils/soundFx';
import { TopBar } from './components/TopBar';
import { BriefingScreen } from './components/BriefingScreen';
import { WindowsTerminal } from './components/WindowsTerminal';
import { InvestigationDeck } from './components/InvestigationDeck';
import { DemoCoachBanner } from './components/DemoCoachBanner';
import { LearnCoachBanner } from './components/LearnCoachBanner';
import { LiveServerTelemetry } from './components/LiveServerTelemetry';
import { CommandBootcampView } from './components/CommandBootcampView';
import {
  TERMINAL_SYNC_CHANNEL,
  TerminalSyncMessage,
} from './components/PopoutTerminalView';
import { NetworkTopologyPanel } from './components/NetworkTopologyPanel';
import { CaseFileView } from './components/CaseFileView';
import { DebriefModal } from './components/DebriefModal';
import { CommandRefModal } from './components/CommandRefModal';
import { ScenarioMapView } from './components/ScenarioMapView';
import { FinalScoreScreen } from './components/FinalScoreScreen';

const STORAGE_KEY = 'faultline_progress_v1';
const PLAYER_NAME_KEY = 'faultline_player_name_v1';
const DIFFICULTY_KEY = 'faultline_difficulty_v1';
const SOUND_KEY = 'faultline_sound_v1';
const TELEMETRY_KEY = 'faultline_shift_telemetry_v1';
const STUCK_IDLE_MS = 60_000;

interface ShiftTelemetry {
  startedAt: number | null;
  completedAt: number | null;
  usedLearn: boolean;
  usedStandard: boolean;
  commandHintsUsed: number;
}

const DEFAULT_TELEMETRY: ShiftTelemetry = {
  startedAt: null,
  completedAt: null,
  usedLearn: false,
  usedStandard: false,
  commandHintsUsed: 0,
};

function loadShiftTelemetry(): ShiftTelemetry {
  try {
    const raw = localStorage.getItem(TELEMETRY_KEY);
    if (!raw) return DEFAULT_TELEMETRY;
    return { ...DEFAULT_TELEMETRY, ...(JSON.parse(raw) as Partial<ShiftTelemetry>) };
  } catch {
    return DEFAULT_TELEMETRY;
  }
}

function formatNowShort(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function createInitialChatBubblesFor(scenarioId: string): ChatBubble[] {
  const cfg = SCENARIO_CHATS[scenarioId];
  if (!cfg) return [];
  return [
    {
      id: `${scenarioId}-opening`,
      sender: cfg.customerName,
      role: cfg.customerRole,
      isTechnician: false,
      time: cfg.openingTime,
      text: cfg.openingMessage,
    },
  ];
}

function createInitialChatMap(): Record<string, ChatBubble[]> {
  const map: Record<string, ChatBubble[]> = {};
  Object.keys(SCENARIO_CHATS).forEach((id) => {
    map[id] = createInitialChatBubblesFor(id);
  });
  return map;
}

function buildInitialLines(scenario: ScenarioConfig): TerminalLine[] {
  const m = scenario.initialMachine;
  return [
    makeLine('system', `${m.osName} [Version ${m.osVersion}]`),
    makeLine('system', `(c) Meridian Freight & Logistics IT Remote Console — Host: ${m.hostname}`),
    makeLine('system', `Ticket ${scenario.code} · Logged session: ${m.currentUser}. Type "help" for commands.`),
  ];
}

function createInitialProgress(scenario: ScenarioConfig, unlocked: boolean): ScenarioProgress {
  return {
    scenarioId: scenario.id,
    status: unlocked ? 'active' : 'locked',
    machine: JSON.parse(JSON.stringify(scenario.initialMachine)),
    terminalLines: buildInitialLines(scenario),
    commandHistory: [],
    validDiagnosticCommands: [],
    invalidCommandCount: 0,
    discoveredEvidenceIds: [],
    revealedHintLevels: [],
    hypothesisSolved: false,
    wrongHypothesisIds: [],
    completedRepairIds: [],
    wrongRepairIds: [],
    verifiedCheckIds: [],
    notes: '',
    score: null,
  };
}

function createInitialProgressMap(): Record<string, ScenarioProgress> {
  const map: Record<string, ScenarioProgress> = {};
  SCENARIOS.forEach((sc, idx) => {
    map[sc.id] = createInitialProgress(sc, idx === 0);
  });
  return map;
}

function loadSavedProgress(): Record<string, ScenarioProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgressMap();
    const parsed = JSON.parse(raw) as Record<string, ScenarioProgress>;
    const fresh = createInitialProgressMap();
    for (const sc of SCENARIOS) {
      if (parsed[sc.id] && parsed[sc.id].machine) {
        fresh[sc.id] = parsed[sc.id];
      }
    }
    return fresh;
  } catch {
    return createInitialProgressMap();
  }
}

export default function App() {
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem(PLAYER_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [difficultyMode, setDifficultyMode] = useState<DifficultyMode>(() => {
    try {
      const saved = localStorage.getItem(DIFFICULTY_KEY);
      return saved === 'standard' ? 'standard' : 'learn';
    } catch {
      return 'learn';
    }
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'false';
    } catch {
      return true;
    }
  });

  const [progressMap, setProgressMap] = useState<Record<string, ScenarioProgress>>(() =>
    loadSavedProgress()
  );
  const [demoProgress, setDemoProgress] = useState<ScenarioProgress>(() =>
    createInitialProgress(DEMO_SCENARIO, true)
  );
  const [isDemoActive, setIsDemoActive] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('briefing');
  const [activeScenarioId, setActiveScenarioId] = useState<string>('case-1');
  const [activeDeckTab, setActiveDeckTab] = useState<DeckTab>('ticket');
  const [showCommandRef, setShowCommandRef] = useState(false);
  const [showNetworkMap, setShowNetworkMap] = useState(false);
  const [debriefScenarioId, setDebriefScenarioId] = useState<string | null>(null);
  const [instructorMode, setInstructorMode] = useState(false);

  // Detached / Expanded Command Prompt state
  const [isTerminalExpanded, setIsTerminalExpanded] = useState(false);
  const [isTerminalPoppedOut, setIsTerminalPoppedOut] = useState(false);
  const popoutWindowRef = useRef<Window | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Live Customer Chat state per scenario
  const [chatBubblesByScenario, setChatBubblesByScenario] = useState<Record<string, ChatBubble[]>>(
    () => createInitialChatMap()
  );
  const [askedQuestionsByScenario, setAskedQuestionsByScenario] = useState<Record<string, string[]>>(
    {}
  );
  const [isCustomerTyping, setIsCustomerTyping] = useState(false);
  const typingTimerRef = useRef<number | null>(null);
  const firedNudgeIdsRef = useRef<Set<string>>(new Set());
  const firedRepairedChatIdsRef = useRef<Set<string>>(new Set());

  // Streaming state for realistic ping / tracert pacing
  const [isStreaming, setIsStreaming] = useState(false);
  const streamTimersRef = useRef<number[]>([]);

  // Live colleague message banner state
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const [incomingMessage, setIncomingMessage] = useState<ColleagueMessage | null>(null);

  // Two-strike command coach pop-up (strict syntax: never auto-executes)
  const nearMissCountsRef = useRef<Record<string, number>>({});
  const [commandCoach, setCommandCoach] = useState<{
    strike: 1 | 2;
    suggestedCommand: string;
  } | null>(null);

  // "Stuck?" inactivity clue pop-up
  const [showStuckPopup, setShowStuckPopup] = useState(false);

  // Learn Mode interactive Command Hints drawer & live command evaluation feedback
  const [commandHintsOpen, setCommandHintsOpen] = useState(false);
  const [lastLearnCommandFeedback, setLastLearnCommandFeedback] =
    useState<CommandEvaluationFeedback | null>(null);

  // Shift assessment telemetry (time taken, mode used, command hints checked)
  const [shiftTelemetry, setShiftTelemetry] = useState<ShiftTelemetry>(() => loadShiftTelemetry());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAYER_NAME_KEY, playerName);
    } catch {
      // Ignore storage quota errors
    }
  }, [playerName]);

  useEffect(() => {
    try {
      localStorage.setItem(DIFFICULTY_KEY, difficultyMode);
    } catch {
      // Ignore storage errors
    }
  }, [difficultyMode]);

  useEffect(() => {
    try {
      localStorage.setItem(SOUND_KEY, String(soundEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(TELEMETRY_KEY, JSON.stringify(shiftTelemetry));
    } catch {
      // Ignore storage errors
    }
  }, [shiftTelemetry]);

  // Record shift start time & mode(s) used whenever working real cases
  useEffect(() => {
    if (activeView !== 'workspace' || isDemoActive) return;
    setShiftTelemetry((prev) => {
      const nextStarted = prev.startedAt ?? Date.now();
      const nextLearn = prev.usedLearn || difficultyMode === 'learn';
      const nextStandard = prev.usedStandard || difficultyMode === 'standard';
      if (
        prev.startedAt === nextStarted &&
        prev.usedLearn === nextLearn &&
        prev.usedStandard === nextStandard
      ) {
        return prev;
      }
      return {
        ...prev,
        startedAt: nextStarted,
        usedLearn: nextLearn,
        usedStandard: nextStandard,
      };
    });
  }, [activeView, isDemoActive, difficultyMode]);

  const cancelActiveStream = (appendCancelLine = false) => {
    if (streamTimersRef.current.length > 0) {
      streamTimersRef.current.forEach((id) => window.clearTimeout(id));
      streamTimersRef.current = [];
    }
    if (isStreaming) {
      setIsStreaming(false);
      if (appendCancelLine) {
        updateActiveProgress((curr) => ({
          ...curr,
          terminalLines: [...curr.terminalLines, makeLine('system', '^C (Command terminated by user)')],
        }));
      }
    }
  };

  useEffect(() => {
    return () => {
      streamTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const activeScenario = isDemoActive
    ? DEMO_SCENARIO
    : SCENARIOS.find((s) => s.id === activeScenarioId) || SCENARIOS[0];
  const activeProgress = isDemoActive ? demoProgress : progressMap[activeScenario.id];

  const solvedScenarios = SCENARIOS.filter((s) => progressMap[s.id]?.status === 'solved');
  const unlockedCaseNumbers = solvedScenarios.map((s) => s.number);
  const unlockedClues = solvedScenarios.map((s) => s.caseFileClue);
  const cumulativeScore = solvedScenarios.reduce(
    (sum, s) => sum + (progressMap[s.id]?.score?.totalScore || 0),
    0
  );
  const hasStarted = SCENARIOS.some(
    (s) =>
      progressMap[s.id]?.commandHistory.length > 0 ||
      progressMap[s.id]?.status === 'solved'
  );

  const allRepairsDone = activeScenario.requiredRepairIds.every((id) =>
    activeProgress.completedRepairIds.includes(id)
  );
  const allVerified = activeProgress.verifiedCheckIds.length >= activeScenario.verifications.length;
  const learnCorrectCommandCount = countCorrectLearnCommands(activeScenario.id, activeProgress);

  const activeMessages = getUnlockedMessages(
    activeScenario.id,
    activeProgress.discoveredEvidenceIds,
    allRepairsDone,
    allVerified
  );

  // Detect newly unlocked mid-case colleague messages and pop a non-blocking banner
  useEffect(() => {
    for (const msg of activeMessages) {
      if (!seenMessageIdsRef.current.has(msg.id)) {
        seenMessageIdsRef.current.add(msg.id);
        if (msg.trigger !== 'start' && activeView === 'workspace') {
          setIncomingMessage(msg);
          playSoundFx('message', soundEnabled);
        }
      }
    }
  }, [activeMessages, activeView, soundEnabled]);

  // Persistent impatient customer follow-up nudges while case is unresolved
  useEffect(() => {
    if (activeView !== 'workspace' || activeProgress.status === 'solved' || allRepairsDone) {
      return;
    }
    const cfg = SCENARIO_CHATS[activeScenario.id];
    if (!cfg || cfg.impatientNudges.length === 0) return;

    const timers: number[] = [];
    cfg.impatientNudges.forEach((nudge) => {
      if (firedNudgeIdsRef.current.has(nudge.id)) return;
      const t = window.setTimeout(() => {
        if (firedNudgeIdsRef.current.has(nudge.id)) return;
        firedNudgeIdsRef.current.add(nudge.id);
        const now = formatNowShort();
        setChatBubblesByScenario((prev) => ({
          ...prev,
          [activeScenario.id]: [
            ...(prev[activeScenario.id] || createInitialChatBubblesFor(activeScenario.id)),
            {
              id: nudge.id,
              sender: cfg.customerName,
              role: cfg.customerRole,
              isTechnician: false,
              time: now,
              text: nudge.text,
            },
          ],
        }));
        playSoundFx('message', soundEnabled);
        setIncomingMessage({
          id: nudge.id,
          scenarioId: activeScenario.id,
          sender: cfg.customerName,
          role: cfg.customerRole,
          time: now,
          text: nudge.text,
          trigger: `evidence:${nudge.id}`,
        });
      }, nudge.afterSeconds * 1000);
      timers.push(t);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [activeView, activeScenario.id, activeProgress.status, allRepairsDone, soundEnabled]);

  // Append customer's relieved confirmation reply when repairs finish
  useEffect(() => {
    if (!allRepairsDone || activeView !== 'workspace') return;
    const cfg = SCENARIO_CHATS[activeScenario.id];
    if (!cfg || firedRepairedChatIdsRef.current.has(activeScenario.id)) return;

    firedRepairedChatIdsRef.current.add(activeScenario.id);
    const now = formatNowShort();
    setChatBubblesByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: [
        ...(prev[activeScenario.id] || createInitialChatBubblesFor(activeScenario.id)),
        {
          id: `${activeScenario.id}-repaired-reply`,
          sender: cfg.customerName,
          role: cfg.customerRole,
          isTechnician: false,
          time: now,
          text: cfg.repairedReply,
        },
      ],
    }));
    playSoundFx('message', soundEnabled);
  }, [allRepairsDone, activeView, activeScenario.id, soundEnabled]);

  // Escape key closes fullscreen expanded terminal overlay
  useEffect(() => {
    if (!isTerminalExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsTerminalExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTerminalExpanded]);

  const nextUnrevealedHint = activeScenario.hints.find(
    (h) => !activeProgress.revealedHintLevels.includes(h.level)
  );

  // Inactivity watcher for the "Stuck?" clue pop-up
  useEffect(() => {
    const canWatchIdle =
      activeView === 'workspace' &&
      !isDemoActive &&
      activeProgress.status !== 'solved' &&
      !isStreaming &&
      !showCommandRef &&
      !debriefScenarioId;

    if (!canWatchIdle) {
      setShowStuckPopup(false);
      return;
    }

    if (showStuckPopup) return;

    let timerId = window.setTimeout(() => {
      setShowStuckPopup(true);
    }, STUCK_IDLE_MS);

    const resetIdleTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setShowStuckPopup(true);
      }, STUCK_IDLE_MS);
    };

    window.addEventListener('keydown', resetIdleTimer);
    window.addEventListener('pointerdown', resetIdleTimer);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('pointerdown', resetIdleTimer);
    };
  }, [
    activeView,
    isDemoActive,
    activeScenario.id,
    activeProgress.status,
    activeProgress.commandHistory.length,
    activeProgress.completedRepairIds.length,
    activeDeckTab,
    isStreaming,
    showCommandRef,
    debriefScenarioId,
    showStuckPopup,
  ]);

  const updateProgressById = (
    targetId: string,
    isDemoTarget: boolean,
    updater: (curr: ScenarioProgress) => ScenarioProgress
  ) => {
    if (isDemoTarget) {
      setDemoProgress((curr) => updater(curr));
    } else {
      setProgressMap((prev) => {
        const curr = prev[targetId];
        if (!curr) return prev;
        return {
          ...prev,
          [targetId]: updater(curr),
        };
      });
    }
  };

  const updateActiveProgress = (updater: (curr: ScenarioProgress) => ScenarioProgress) => {
    updateProgressById(activeScenario.id, isDemoActive, updater);
  };

  // ---------- Handlers ----------

  const handleStartDemo = () => {
    cancelActiveStream(false);
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setDemoProgress(createInitialProgress(DEMO_SCENARIO, true));
    setIsDemoActive(true);
    setIncomingMessage(null);
    setActiveDeckTab('ticket');
    setDebriefScenarioId(null);
    setActiveView('workspace');
  };

  const handleExitDemoToCase1 = () => {
    cancelActiveStream(false);
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setIsDemoActive(false);
    setIncomingMessage(null);
    setDebriefScenarioId(null);
    setActiveScenarioId('case-1');
    setActiveDeckTab('ticket');
    setActiveView('workspace');
  };

  const handleRunCommand = (rawCommand: string) => {
    if (isStreaming) return;
    const scenario = activeScenario;
    const targetId = scenario.id;
    const isDemoTarget = isDemoActive;
    const curr = activeProgress;

    const trimmed = rawCommand.trim();
    setShowStuckPopup(false);
    const promptLine = makeLine('prompt', `${curr.machine.currentDir}>${rawCommand}`);
    const res = executeTerminalCommand(
      rawCommand,
      curr.machine,
      scenario,
      curr.completedRepairIds
    );

    if (res.commandCategory === 'invalid') {
      playSoundFx('error', soundEnabled);
      const suggestion = detectNearMissCommand(trimmed);
      if (suggestion) {
        const nextCount = (nearMissCountsRef.current[suggestion.key] || 0) + 1;
        nearMissCountsRef.current[suggestion.key] = nextCount;
        setCommandCoach({
          strike: nextCount >= 2 ? 2 : 1,
          suggestedCommand: suggestion.suggestedCommand,
        });
      } else {
        setCommandCoach(null);
      }
    } else {
      nearMissCountsRef.current = {};
      setCommandCoach(null);
    }

    if (res.commandCategory === 'clear') {
      updateProgressById(targetId, isDemoTarget, (c) => ({
        ...c,
        terminalLines: buildInitialLines(scenario),
      }));
      return;
    }

    const newlyAddedEvidence = res.newEvidenceIds.filter(
      (id) => !curr.discoveredEvidenceIds.includes(id)
    );
    const newlyVerified = res.newVerificationIds.filter(
      (id) => !curr.verifiedCheckIds.includes(id)
    );
    const newlyRepaired = res.newCompletedRepairIds.filter(
      (id) => !curr.completedRepairIds.includes(id)
    );

    const extraNotices: TerminalLine[] = [];
    for (const evId of newlyAddedEvidence) {
      const evObj = scenario.evidence.find((e) => e.id === evId);
      if (evObj) {
        extraNotices.push(makeLine('clue', `[Evidence Logged] ${evObj.title}`));
      }
    }
    for (const repId of newlyRepaired) {
      const repObj = scenario.repairs.find((r) => r.id === repId);
      if (repObj) {
        extraNotices.push(
          makeLine(
            'success',
            `[Remediation Applied via CLI] ${repObj.title} — run post-fix verification commands to confirm recovery.`
          )
        );
      }
    }
    for (const verId of newlyVerified) {
      const verObj = scenario.verifications.find((v) => v.id === verId);
      if (verObj) {
        extraNotices.push(makeLine('success', `[Verification Confirmed] ${verObj.label}`));
      }
    }

    if (newlyRepaired.length > 0 || newlyVerified.length > 0) {
      playSoundFx('success', soundEnabled);
    } else if (newlyAddedEvidence.length > 0) {
      playSoundFx('evidence', soundEnabled);
    }

    if (difficultyMode === 'learn' && !isDemoTarget) {
      const evalFeedback = evaluateManualCommandForLearn(
        scenario.id,
        rawCommand,
        res.commandCategory,
        newlyAddedEvidence.length > 0
      );
      if (evalFeedback) {
        setLastLearnCommandFeedback(evalFeedback);
      }
    }

    const firstWord = (trimmed.split(/\s+/)[0] || '').toLowerCase();
    const shouldStream =
      (firstWord === 'ping' || firstWord === 'tracert') && res.outputLines.length > 3;

    const applyFinalMetadata = (c: ScenarioProgress, trailingLines: TerminalLine[] = []): ScenarioProgress => {
      const nextHistory = trimmed ? [...c.commandHistory, trimmed] : c.commandHistory;
      const nextValidDiag =
        res.commandCategory === 'diagnostic' && res.normalizedCommand
          ? Array.from(new Set([...c.validDiagnosticCommands, res.normalizedCommand]))
          : c.validDiagnosticCommands;

      const updated: ScenarioProgress = {
        ...c,
        machine: res.nextMachine,
        terminalLines: [...c.terminalLines, ...trailingLines],
        commandHistory: nextHistory,
        validDiagnosticCommands: nextValidDiag,
        invalidCommandCount:
          res.commandCategory === 'invalid' ? c.invalidCommandCount + 1 : c.invalidCommandCount,
        discoveredEvidenceIds: Array.from(
          new Set([...c.discoveredEvidenceIds, ...res.newEvidenceIds])
        ),
        completedRepairIds: Array.from(
          new Set([...c.completedRepairIds, ...res.newCompletedRepairIds])
        ),
        verifiedCheckIds: Array.from(
          new Set([...c.verifiedCheckIds, ...res.newVerificationIds])
        ),
      };
      if (updated.status === 'solved') {
        updated.score = calculateScenarioScore(scenario, updated);
      }
      return updated;
    };

    if (!shouldStream) {
      updateProgressById(targetId, isDemoTarget, (c) =>
        applyFinalMetadata(c, [promptLine, ...res.outputLines, ...extraNotices])
      );
      return;
    }

    // Realistic line-by-line streaming for ping & tracert
    const headerCount = firstWord === 'tracert' ? 4 : 2;
    const headerLines = res.outputLines.slice(0, headerCount);
    const bodyLines = res.outputLines.slice(headerCount);

    setIsStreaming(true);
    updateProgressById(targetId, isDemoTarget, (c) => ({
      ...c,
      terminalLines: [...c.terminalLines, promptLine, ...headerLines],
    }));

    let elapsed = 0;
    const timers: number[] = [];

    bodyLines.forEach((line, idx) => {
      const isReplyOrHop =
        line.text.startsWith('Reply from') ||
        line.text.includes('Request timed out') ||
        line.text.includes('transmit failed') ||
        line.text.includes('General failure') ||
        /^\s+\d+\s+/.test(line.text);

      const stepDelay = isReplyOrHop
        ? line.text.includes('timed out') || line.text.includes('General failure')
          ? 340
          : 210
        : 60;

      elapsed += stepDelay;
      const isLast = idx === bodyLines.length - 1;

      const t = window.setTimeout(() => {
        if (isLast) {
          streamTimersRef.current = [];
          setIsStreaming(false);
          updateProgressById(targetId, isDemoTarget, (c) =>
            applyFinalMetadata(c, [line, ...extraNotices])
          );
        } else {
          updateProgressById(targetId, isDemoTarget, (c) => ({
            ...c,
            terminalLines: [...c.terminalLines, line],
          }));
        }
      }, elapsed);
      timers.push(t);
    });

    streamTimersRef.current = timers;
  };

  const handleClearTerminal = () => {
    cancelActiveStream(false);
    updateActiveProgress((curr) => ({
      ...curr,
      terminalLines: buildInitialLines(activeScenario),
    }));
  };

  const handleAskQuestion = (questionId: string) => {
    const scenarioId = activeScenario.id;
    const cfg = SCENARIO_CHATS[scenarioId];
    if (!cfg) return;
    const q = cfg.questions.find((item) => item.id === questionId);
    if (!q) return;

    const alreadyAsked = askedQuestionsByScenario[scenarioId] || [];
    if (alreadyAsked.includes(questionId)) return;

    const techName = playerName.trim() || 'You (IT Support)';
    const now = formatNowShort();

    setAskedQuestionsByScenario((prev) => ({
      ...prev,
      [scenarioId]: [...(prev[scenarioId] || []), questionId],
    }));

    setChatBubblesByScenario((prev) => ({
      ...prev,
      [scenarioId]: [
        ...(prev[scenarioId] || createInitialChatBubblesFor(scenarioId)),
        {
          id: `${questionId}-tech`,
          sender: techName,
          role: 'IT Support',
          isTechnician: true,
          time: now,
          text: q.label,
        },
      ],
    }));

    setIsCustomerTyping(true);
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }

    typingTimerRef.current = window.setTimeout(() => {
      setIsCustomerTyping(false);
      setChatBubblesByScenario((prev) => ({
        ...prev,
        [scenarioId]: [
          ...(prev[scenarioId] || createInitialChatBubblesFor(scenarioId)),
          {
            id: `${questionId}-reply`,
            sender: cfg.customerName,
            role: cfg.customerRole,
            isTechnician: false,
            time: formatNowShort(),
            text: q.reply,
          },
        ],
      }));
      playSoundFx('message', soundEnabled);
    }, q.delayMs ?? 650);
  };

  const handlePopOutTerminal = () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?popout=terminal`;
      const win = window.open(
        url,
        'faultline_terminal_window',
        'width=920,height=640,menubar=no,toolbar=no,location=no,status=no'
      );
      if (win && !win.closed) {
        popoutWindowRef.current = win;
        setIsTerminalPoppedOut(true);
        win.focus();
      } else {
        // Popup blocked (e.g. sandboxed iframe) — fall back smoothly to full-window expanded terminal
        setIsTerminalExpanded(true);
      }
    } catch {
      setIsTerminalExpanded(true);
    }
  };

  const handleRecallPopout = () => {
    broadcastChannelRef.current?.postMessage({ type: 'RECALL_CLOSE' } satisfies TerminalSyncMessage);
    try {
      if (popoutWindowRef.current && !popoutWindowRef.current.closed) {
        popoutWindowRef.current.close();
      }
    } catch {
      // ignore cross-window close errors
    }
    popoutWindowRef.current = null;
    setIsTerminalPoppedOut(false);
  };

  // Refs keeping BroadcastChannel callbacks fresh without re-binding channel
  const latestPopoutHandlersRef = useRef({
    runCommand: handleRunCommand,
    cancelStream: () => cancelActiveStream(true),
    clearTerminal: handleClearTerminal,
    getStateSync: (): TerminalSyncMessage => ({
      type: 'STATE_SYNC',
      machine: activeProgress.machine,
      lines: activeProgress.terminalLines,
      commandHistory: activeProgress.commandHistory,
      isStreaming,
      scenarioCode: activeScenario.code,
      scenarioTitle: activeScenario.title,
    }),
  });
  latestPopoutHandlersRef.current = {
    runCommand: handleRunCommand,
    cancelStream: () => cancelActiveStream(true),
    clearTerminal: handleClearTerminal,
    getStateSync: () => ({
      type: 'STATE_SYNC',
      machine: activeProgress.machine,
      lines: activeProgress.terminalLines,
      commandHistory: activeProgress.commandHistory,
      isStreaming,
      scenarioCode: activeScenario.code,
      scenarioTitle: activeScenario.title,
    }),
  };

  // BroadcastChannel listener for Pop-Out Terminal Window
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(TERMINAL_SYNC_CHANNEL);
    broadcastChannelRef.current = ch;

    ch.onmessage = (event: MessageEvent<TerminalSyncMessage>) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'POPOUT_READY') {
        setIsTerminalPoppedOut(true);
        ch.postMessage(latestPopoutHandlersRef.current.getStateSync());
      } else if (msg.type === 'POPOUT_CLOSED') {
        setIsTerminalPoppedOut(false);
        popoutWindowRef.current = null;
      } else if (msg.type === 'RUN_COMMAND') {
        latestPopoutHandlersRef.current.runCommand(msg.command);
      } else if (msg.type === 'CANCEL_STREAM') {
        latestPopoutHandlersRef.current.cancelStream();
      } else if (msg.type === 'CLEAR_TERMINAL') {
        latestPopoutHandlersRef.current.clearTerminal();
      }
    };

    return () => {
      ch.close();
      broadcastChannelRef.current = null;
    };
  }, []);

  // Push live terminal state updates to the detached window whenever state changes
  useEffect(() => {
    if (!isTerminalPoppedOut || !broadcastChannelRef.current) return;
    broadcastChannelRef.current.postMessage(latestPopoutHandlersRef.current.getStateSync());
  }, [
    isTerminalPoppedOut,
    activeProgress.machine,
    activeProgress.terminalLines,
    activeProgress.commandHistory,
    isStreaming,
    activeScenario.code,
    activeScenario.title,
  ]);

  const handleSelectHypothesis = (hypothesisId: string) => {
    const hyp = activeScenario.hypotheses.find((h) => h.id === hypothesisId);
    if (!hyp) return;
    playSoundFx(hyp.isCorrect ? 'success' : 'error', soundEnabled);

    updateActiveProgress((curr) => {
      if (curr.hypothesisSolved) return curr;
      if (hyp.isCorrect) {
        return { ...curr, hypothesisSolved: true };
      }
      return {
        ...curr,
        wrongHypothesisIds: Array.from(new Set([...curr.wrongHypothesisIds, hypothesisId])),
      };
    });
  };

  const handleApplyRepair = (repairId: string) => {
    const rep = activeScenario.repairs.find((r) => r.id === repairId);
    if (!rep) return;
    playSoundFx(rep.isCorrect ? 'success' : 'error', soundEnabled);

    updateActiveProgress((curr) => {
      if (!rep.isCorrect) {
        return {
          ...curr,
          wrongRepairIds: Array.from(new Set([...curr.wrongRepairIds, repairId])),
        };
      }

      const updatedMachine = applyMachineRepair(curr.machine, rep.applyKey);
      const nextCompleted = Array.from(new Set([...curr.completedRepairIds, repairId]));
      const notice = makeLine(
        'success',
        `[Remediation Applied] ${rep.title}. Run diagnostic commands now to verify system recovery.`
      );

      return {
        ...curr,
        machine: updatedMachine,
        completedRepairIds: nextCompleted,
        terminalLines: [...curr.terminalLines, notice],
      };
    });
  };

  const handleRevealHint = (level: 1 | 2 | 3) => {
    updateActiveProgress((curr) => {
      if (curr.revealedHintLevels.includes(level)) return curr;
      return {
        ...curr,
        revealedHintLevels: [...curr.revealedHintLevels, level],
      };
    });
  };

  const handleNotesChange = (notes: string) => {
    updateActiveProgress((curr) => ({ ...curr, notes }));
  };

  const handleCompleteCase = () => {
    cancelActiveStream(false);
    const scenario = activeScenario;
    if (isDemoActive) {
      setDemoProgress((curr) => ({
        ...curr,
        status: 'solved',
        score: calculateScenarioScore(DEMO_SCENARIO, curr),
      }));
      setDebriefScenarioId(DEMO_SCENARIO.id);
      return;
    }

    setProgressMap((prev) => {
      const curr = prev[scenario.id];
      if (!curr) return prev;
      const finalScore = calculateScenarioScore(scenario, curr);
      const updatedCurr: ScenarioProgress = {
        ...curr,
        status: 'solved',
        score: finalScore,
      };

      const nextMap: Record<string, ScenarioProgress> = {
        ...prev,
        [scenario.id]: updatedCurr,
      };

      const nextScenario = SCENARIOS.find((s) => s.number === scenario.number + 1);
      if (nextScenario && nextMap[nextScenario.id]?.status === 'locked') {
        nextMap[nextScenario.id] = {
          ...nextMap[nextScenario.id],
          status: 'active',
        };
      }

      const allNowSolved = SCENARIOS.every((s) => nextMap[s.id]?.status === 'solved');
      if (allNowSolved) {
        setShiftTelemetry((t) => ({ ...t, completedAt: t.completedAt ?? Date.now() }));
      }

      return nextMap;
    });
    setDebriefScenarioId(scenario.id);
  };

  const handleResetCurrentCase = () => {
    cancelActiveStream(false);
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setIncomingMessage(null);
    setIsCustomerTyping(false);
    firedRepairedChatIdsRef.current.delete(activeScenario.id);
    const cfg = SCENARIO_CHATS[activeScenario.id];
    if (cfg) {
      cfg.impatientNudges.forEach((n) => firedNudgeIdsRef.current.delete(n.id));
    }
    setAskedQuestionsByScenario((prev) => ({ ...prev, [activeScenario.id]: [] }));
    setChatBubblesByScenario((prev) => ({
      ...prev,
      [activeScenario.id]: createInitialChatBubblesFor(activeScenario.id),
    }));
    setCommandHintsOpen(false);
    setLastLearnCommandFeedback(null);
    if (isDemoActive) {
      setDemoProgress(createInitialProgress(DEMO_SCENARIO, true));
    } else {
      setProgressMap((prev) => ({
        ...prev,
        [activeScenario.id]: createInitialProgress(activeScenario, true),
      }));
    }
    setActiveDeckTab('ticket');
  };

  const handleResetAll = () => {
    cancelActiveStream(false);
    seenMessageIdsRef.current.clear();
    firedNudgeIdsRef.current.clear();
    firedRepairedChatIdsRef.current.clear();
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setIncomingMessage(null);
    setIsCustomerTyping(false);
    setCommandHintsOpen(false);
    setLastLearnCommandFeedback(null);
    setAskedQuestionsByScenario({});
    setChatBubblesByScenario(createInitialChatMap());
    const fresh = createInitialProgressMap();
    setProgressMap(fresh);
    setDemoProgress(createInitialProgress(DEMO_SCENARIO, true));
    setIsDemoActive(false);
    setActiveScenarioId('case-1');
    setActiveDeckTab('ticket');
    setDebriefScenarioId(null);
    setPlayerName('');
    setActiveView('briefing');
    setShiftTelemetry(DEFAULT_TELEMETRY);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PLAYER_NAME_KEY);
    localStorage.removeItem(TELEMETRY_KEY);
  };

  const handleSelectScenario = (scenarioId: string) => {
    cancelActiveStream(false);
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setIncomingMessage(null);
    setCommandHintsOpen(false);
    setLastLearnCommandFeedback(null);
    setIsDemoActive(false);
    setActiveScenarioId(scenarioId);
    setActiveDeckTab('ticket');
    setActiveView('workspace');
  };

  const handleNavigate = (view: ActiveView) => {
    cancelActiveStream(false);
    setCommandCoach(null);
    setShowStuckPopup(false);
    setActiveView(view);
  };

  const handleSkipToEnding = () => {
    cancelActiveStream(false);
    nearMissCountsRef.current = {};
    setCommandCoach(null);
    setShowStuckPopup(false);
    setIncomingMessage(null);
    setDebriefScenarioId(null);
    setIsDemoActive(false);

    const completedMap: Record<string, ScenarioProgress> = {};
    for (const sc of SCENARIOS) {
      let repairedMachine = JSON.parse(JSON.stringify(sc.initialMachine));
      for (const rep of sc.repairs) {
        if (rep.isCorrect) {
          repairedMachine = applyMachineRepair(repairedMachine, rep.applyKey);
        }
      }

      const solvedProgress: ScenarioProgress = {
        scenarioId: sc.id,
        status: 'solved',
        machine: repairedMachine,
        terminalLines: buildInitialLines(sc),
        commandHistory: ['ipconfig /all', 'ping 192.168.10.1', 'netstat -ano', 'sc query', 'route print'],
        validDiagnosticCommands: ['ipconfig /all', 'ping 192.168.10.1', 'netstat -ano', 'sc query', 'route print'],
        invalidCommandCount: 0,
        discoveredEvidenceIds: sc.evidence.map((e) => e.id),
        revealedHintLevels: [],
        hypothesisSolved: true,
        wrongHypothesisIds: [],
        completedRepairIds: [...sc.requiredRepairIds],
        wrongRepairIds: [],
        verifiedCheckIds: sc.verifications.map((v) => v.id),
        notes: '',
        score: null,
      };
      solvedProgress.score = calculateScenarioScore(sc, solvedProgress);
      completedMap[sc.id] = solvedProgress;
    }

    setProgressMap(completedMap);
    if (!playerName.trim()) {
      setPlayerName('Instructor Preview');
    }
    setActiveView('results');
  };

  const workflowStages = [
    { id: 'triage', label: '1. Triage', done: activeProgress.commandHistory.length > 0 },
    { id: 'evidence', label: '2. Evidence', done: activeProgress.discoveredEvidenceIds.length >= 2 },
    { id: 'hypothesis', label: '3. Hypothesis', done: activeProgress.hypothesisSolved },
    { id: 'fix', label: '4. Fix', done: allRepairsDone },
    { id: 'verify', label: '5. Verify', done: allVerified },
  ];

  const prevScenario = !isDemoActive
    ? SCENARIOS.find((s) => s.number === activeScenario.number - 1)
    : undefined;
  const nextScenario = !isDemoActive
    ? SCENARIOS.find((s) => s.number === activeScenario.number + 1)
    : undefined;
  const canGoNext =
    !!nextScenario &&
    (instructorMode ||
      progressMap[nextScenario.id]?.status === 'active' ||
      progressMap[nextScenario.id]?.status === 'solved');

  const debriefScenario =
    debriefScenarioId === DEMO_SCENARIO.id
      ? DEMO_SCENARIO
      : debriefScenarioId
      ? SCENARIOS.find((s) => s.id === debriefScenarioId) || null
      : null;
  const debriefProgress =
    debriefScenarioId === DEMO_SCENARIO.id
      ? demoProgress
      : debriefScenario
      ? progressMap[debriefScenario.id]
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F17] text-[#E8EEF6]">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCommandRef={() => setShowCommandRef(true)}
        unlockedCluesCount={unlockedClues.length}
        solvedCount={solvedScenarios.length}
        totalCases={SCENARIOS.length}
      />

      {activeView === 'briefing' && (
        <BriefingScreen
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          difficultyMode={difficultyMode}
          onDifficultyModeChange={setDifficultyMode}
          hasStarted={hasStarted}
          solvedCount={solvedScenarios.length}
          totalCases={SCENARIOS.length}
          totalScore={cumulativeScore}
          onStartWorkspace={() => {
            setIsDemoActive(false);
            setActiveView('workspace');
          }}
          onStartDemo={handleStartDemo}
          onOpenBootcamp={() => setActiveView('bootcamp')}
          onOpenScenarios={() => setActiveView('scenarios')}
          onOpenCaseFile={() => setActiveView('casefile')}
          onOpenFinalScore={() => setActiveView('results')}
        />
      )}

      {activeView === 'bootcamp' && (
        <CommandBootcampView
          soundEnabled={soundEnabled}
          onBackToBriefing={() => setActiveView('briefing')}
          onStartShift={() => {
            setIsDemoActive(false);
            setActiveView('workspace');
          }}
        />
      )}

      {activeView === 'workspace' && (
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6">
          {/* Guided Walkthrough Coach Banner (Demo Mode only) */}
          {isDemoActive && (
            <DemoCoachBanner
              progress={demoProgress}
              activeTab={activeDeckTab}
              onRunSuggestedCommand={handleRunCommand}
              onSwitchTab={setActiveDeckTab}
              onExitDemo={handleExitDemoToCase1}
            />
          )}

          {/* Learn as you play Coach Banner (Main Cases when Learn mode active) */}
          {!isDemoActive && difficultyMode === 'learn' && (
            <LearnCoachBanner
              scenario={activeScenario}
              progress={activeProgress}
              activeTab={activeDeckTab}
              askedQuestionIds={askedQuestionsByScenario[activeScenario.id] || []}
              correctCommandCount={learnCorrectCommandCount}
              lastCommandFeedback={lastLearnCommandFeedback}
              commandHintsOpen={commandHintsOpen}
              onToggleCommandHints={setCommandHintsOpen}
              onHintPicked={() =>
                setShiftTelemetry((prev) => ({
                  ...prev,
                  commandHintsUsed: prev.commandHintsUsed + 1,
                }))
              }
              onDismissFeedback={() => setLastLearnCommandFeedback(null)}
              onRunSuggestedCommand={handleRunCommand}
              onSwitchTab={setActiveDeckTab}
              onSwitchToStandard={() => setDifficultyMode('standard')}
            />
          )}

          {/* Live Server Telemetry (Case 5 Bandwidth Sparkline & Cases 5–6 Upload Countdown) */}
          {!isDemoActive && (
            <LiveServerTelemetry
              scenario={activeScenario}
              progress={activeProgress}
              allRepairsDone={allRepairsDone}
            />
          )}

          {/* Non-blocking Incoming Colleague Message Notification */}
          {incomingMessage && incomingMessage.scenarioId === activeScenario.id && (
            <div
              role="status"
              className="mb-4 flex items-start justify-between gap-4 rounded-lg border border-amber-500/40 bg-[#141C2A] px-4 py-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <MessageSquare className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2 text-xs">
                    <span className="font-semibold text-[#F8FAFC]">{incomingMessage.sender}</span>
                    <span className="text-[#94A3B8]">{incomingMessage.role}</span>
                    <span aria-hidden="true" className="text-[#475569]">·</span>
                    <span className="font-mono text-[11px] text-amber-400">New message · {incomingMessage.time}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#E2E8F0]">
                    &ldquo;{incomingMessage.text}&rdquo;
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeDeckTab !== 'ticket' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDeckTab('ticket');
                      setIncomingMessage(null);
                    }}
                    className="rounded bg-[#1D2739] px-2.5 py-1 text-xs font-medium text-amber-400 transition-colors hover:bg-[#26344B] whitespace-nowrap cursor-pointer"
                  >
                    Open Thread
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIncomingMessage(null)}
                  aria-label="Dismiss message notification"
                  className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#1E2738] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Compact Workspace Context Strip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2738] pb-3.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#94A3B8]">
                <span className="font-semibold text-amber-400">
                  {isDemoActive
                    ? 'Training Sandbox'
                    : `Case ${activeScenario.number} of ${SCENARIOS.length}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeScenario.code}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProgress.machine.hostname}</span>
                <span aria-hidden="true">·</span>
                <span>{activeScenario.difficulty}</span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-[#F8FAFC]">
                {activeScenario.title}
              </h1>
            </div>

            {/* Workflow Stage Tracker + Case Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <ol
                aria-label="Investigation workflow progress"
                className="hidden 2xl:flex items-center gap-4 font-mono text-xs"
              >
                {workflowStages.map((st) => (
                  <li
                    key={st.id}
                    className={st.done ? 'text-emerald-400 font-medium' : 'text-[#64748B]'}
                  >
                    {st.done ? `✓ ${st.label}` : st.label}
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center gap-2">
                {!isDemoActive && (
                  <button
                    type="button"
                    onClick={() =>
                      setDifficultyMode((m) => (m === 'learn' ? 'standard' : 'learn'))
                    }
                    className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      difficultyMode === 'learn'
                        ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                        : 'border-[#253146] bg-[#111722] text-[#CBD5E1] hover:border-sky-500/40'
                    }`}
                    title="Toggle between Learn as you play and Standard mode"
                  >
                    {difficultyMode === 'learn' ? (
                      <>
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Learn Mode</span>
                      </>
                    ) : (
                      <>
                        <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Standard</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  title={soundEnabled ? 'Sound effects on (click to mute)' : 'Sound muted (click to enable)'}
                  className="inline-flex items-center gap-1 rounded border border-[#253146] bg-[#111722] px-2 py-1.5 text-xs text-[#94A3B8] transition-colors hover:text-[#E2E8F0] whitespace-nowrap cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowNetworkMap((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    showNetworkMap
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-[#253146] bg-[#111722] text-[#E2E8F0] hover:border-amber-500/40 hover:bg-[#192233]'
                  }`}
                >
                  <Network className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showNetworkMap ? 'Hide Network Map' : 'Network Map'}</span>
                </button>

                {prevScenario && (
                  <button
                    type="button"
                    onClick={() => handleSelectScenario(prevScenario.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#253146] bg-[#111722] px-2.5 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:bg-[#192233] whitespace-nowrap cursor-pointer"
                    title={`Switch to Case ${prevScenario.number}`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Case {prevScenario.number}</span>
                  </button>
                )}

                {canGoNext && nextScenario && (
                  <button
                    type="button"
                    onClick={() => handleSelectScenario(nextScenario.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#253146] bg-[#111722] px-2.5 py-1.5 text-xs text-amber-400 transition-colors hover:bg-[#192233] whitespace-nowrap cursor-pointer"
                    title={`Switch to Case ${nextScenario.number}`}
                  >
                    <span>Case {nextScenario.number}</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}

                {activeProgress.status === 'solved' && (
                  <button
                    type="button"
                    onClick={() => setDebriefScenarioId(activeScenario.id)}
                    className="inline-flex items-center gap-1.5 rounded bg-emerald-500/15 border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Debrief</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetCurrentCase}
                  className="inline-flex items-center gap-1.5 rounded border border-[#253146] bg-[#111722] px-2.5 py-1.5 text-xs text-[#94A3B8] transition-colors hover:text-[#E2E8F0] whitespace-nowrap cursor-pointer"
                  title="Reset this workstation to its initial faulty state"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Host</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Live Network Topology Map (Toggleable) */}
          {showNetworkMap && (
            <NetworkTopologyPanel
              key={activeScenario.id}
              scenario={activeScenario}
              progress={activeProgress}
              unlockedCaseNumbers={unlockedCaseNumbers}
              isStreaming={isStreaming}
              onClose={() => setShowNetworkMap(false)}
            />
          )}

          {/* Two-Zone Sandbox Split: Simulated Terminal (Left ~58%) + Investigation Deck (Right ~42%) */}
          <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:min-h-[calc(100vh-170px)]">
            <div className="lg:col-span-7 flex flex-col">
              <WindowsTerminal
                key={activeScenario.id}
                machine={activeProgress.machine}
                lines={activeProgress.terminalLines}
                commandHistory={activeProgress.commandHistory}
                isStreaming={isStreaming}
                isPoppedOut={isTerminalPoppedOut}
                highlightLine={
                  difficultyMode === 'learn' && !isDemoActive
                    ? (lineText) => getTerminalHighlightAnnotation(activeScenario.id, lineText)
                    : undefined
                }
                onRunCommand={handleRunCommand}
                onCancelStream={() => cancelActiveStream(true)}
                onClearTerminal={handleClearTerminal}
                onToggleExpand={() => setIsTerminalExpanded(true)}
                onPopOut={handlePopOutTerminal}
                onRecallPopout={handleRecallPopout}
              />
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <InvestigationDeck
                key={activeScenario.id}
                scenario={activeScenario}
                progress={activeProgress}
                messages={activeMessages}
                chatConfig={SCENARIO_CHATS[activeScenario.id]}
                chatBubbles={
                  chatBubblesByScenario[activeScenario.id] ||
                  createInitialChatBubblesFor(activeScenario.id)
                }
                askedQuestionIds={askedQuestionsByScenario[activeScenario.id] || []}
                isCustomerTyping={isCustomerTyping}
                onAskQuestion={handleAskQuestion}
                isLearnMode={difficultyMode === 'learn' && !isDemoActive}
                correctCommandCount={learnCorrectCommandCount}
                onOpenCommandHints={() => setCommandHintsOpen(true)}
                activeTab={activeDeckTab}
                onTabChange={setActiveDeckTab}
                onSelectHypothesis={handleSelectHypothesis}
                onApplyRepair={handleApplyRepair}
                onRevealHint={handleRevealHint}
                onNotesChange={handleNotesChange}
                onCompleteCase={handleCompleteCase}
                onOpenDebrief={() => setDebriefScenarioId(activeScenario.id)}
              />
            </div>
          </div>

          {/* Fullscreen Expanded Command Prompt Overlay (Fallback + Focus Mode) */}
          {isTerminalExpanded && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Expanded Command Prompt"
              className="fixed inset-0 z-50 flex flex-col bg-[#06090F]/95 p-4 sm:p-6"
            >
              <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col">
                <WindowsTerminal
                  machine={activeProgress.machine}
                  lines={activeProgress.terminalLines}
                  commandHistory={activeProgress.commandHistory}
                  isStreaming={isStreaming}
                  isExpanded
                  highlightLine={
                    difficultyMode === 'learn' && !isDemoActive
                      ? (lineText) => getTerminalHighlightAnnotation(activeScenario.id, lineText)
                      : undefined
                  }
                  onRunCommand={handleRunCommand}
                  onCancelStream={() => cancelActiveStream(true)}
                  onClearTerminal={handleClearTerminal}
                  onToggleExpand={() => setIsTerminalExpanded(false)}
                />
              </div>
            </div>
          )}

          {/* Non-blocking Workspace Assistant Pop-Ups (Command Coach & Stuck? Clue) */}
          {(commandCoach || showStuckPopup) && (
            <div className="pointer-events-none fixed bottom-5 right-5 z-40 flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-3">
              {commandCoach && (
                <div
                  role="status"
                  aria-live="polite"
                  className="pointer-events-auto rounded-lg border border-amber-500/45 bg-[#141C2A] p-4 shadow-xl shadow-black/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <TerminalIcon
                        className="mt-0.5 h-4 w-4 text-amber-400 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        {commandCoach.strike === 1 ? (
                          <>
                            <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                              Try again
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                              You&apos;re on the right track — check your spelling, spacing, or flags and try again.
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                              Psst.. I think you meant
                            </p>
                            <code className="mt-1.5 block rounded border border-[#2A3750] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-amber-300 break-all">
                              {commandCoach.suggestedCommand}
                            </code>
                            <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                              Type it into the command prompt to run it.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCommandCoach(null)}
                      aria-label="Dismiss command tip"
                      className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#1E2738] hover:text-[#F8FAFC] cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {showStuckPopup && (
                <div
                  role="dialog"
                  aria-label="Need a clue?"
                  className="pointer-events-auto rounded-lg border border-amber-500/50 bg-[#141C2A] p-4 shadow-xl shadow-black/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <HelpCircle
                        className="mt-0.5 h-4 w-4 text-amber-400 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                          Stuck?
                        </p>
                        {nextUnrevealedHint ? (
                          <>
                            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                              Things have gone quiet on this host. Want a Tier {nextUnrevealedHint.level} clue for your next step for{' '}
                              <span className="font-mono font-semibold text-amber-300">
                                -{nextUnrevealedHint.cost} pts
                              </span>
                              ?
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  handleRevealHint(nextUnrevealedHint.level);
                                  setActiveDeckTab('hints');
                                  setShowStuckPopup(false);
                                }}
                                className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0B0F17] transition-colors hover:bg-amber-400 cursor-pointer"
                              >
                                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Give me a clue (-{nextUnrevealedHint.cost} pts)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowStuckPopup(false)}
                                className="rounded border border-[#2A3750] bg-[#111722] px-2.5 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:bg-[#1E2738] cursor-pointer"
                              >
                                Keep thinking
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                              All 3 clues for this case are already unlocked. Review your Hints tab or open the Command Guide for syntax.
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDeckTab('hints');
                                  setShowStuckPopup(false);
                                }}
                                className="inline-flex items-center gap-1.5 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#0B0F17] transition-colors hover:bg-amber-400 cursor-pointer"
                              >
                                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>View Hints</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowStuckPopup(false)}
                                className="rounded border border-[#2A3750] bg-[#111722] px-2.5 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:bg-[#1E2738] cursor-pointer"
                              >
                                Keep working
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStuckPopup(false)}
                      aria-label="Dismiss stuck prompt"
                      className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#1E2738] hover:text-[#F8FAFC] cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {activeView === 'casefile' && (
        <CaseFileView
          clues={unlockedClues}
          totalCases={SCENARIOS.length}
          onReturnToWorkspace={() => {
            setIsDemoActive(false);
            setActiveView('workspace');
          }}
        />
      )}

      {activeView === 'scenarios' && (
        <ScenarioMapView
          scenarios={SCENARIOS}
          progressMap={progressMap}
          activeScenarioId={activeScenarioId}
          instructorMode={instructorMode}
          onSetInstructorMode={setInstructorMode}
          onSelectScenario={handleSelectScenario}
          onStartDemo={handleStartDemo}
          onSkipToEnding={handleSkipToEnding}
          onResetAll={handleResetAll}
        />
      )}

      {activeView === 'results' && (
        <FinalScoreScreen
          playerName={playerName}
          scenarios={SCENARIOS}
          progressMap={progressMap}
          shiftModeLabel={
            shiftTelemetry.usedLearn && shiftTelemetry.usedStandard
              ? 'Mixed (Learn + Standard)'
              : shiftTelemetry.usedStandard && !shiftTelemetry.usedLearn
              ? 'Standard'
              : shiftTelemetry.usedLearn
              ? 'Learn as you play'
              : difficultyMode === 'learn'
              ? 'Learn as you play'
              : 'Standard'
          }
          elapsedMinutes={
            shiftTelemetry.startedAt
              ? Math.max(
                  0,
                  Math.round(
                    ((shiftTelemetry.completedAt ?? Date.now()) - shiftTelemetry.startedAt) / 60_000
                  )
                )
              : null
          }
          commandHintsUsed={shiftTelemetry.commandHintsUsed}
          onOpenCaseFile={() => setActiveView('casefile')}
          onReturnToStart={() => setActiveView('briefing')}
          onResetAll={handleResetAll}
        />
      )}

      {/* Command Reference Modal */}
      {showCommandRef && (
        <CommandRefModal onClose={() => setShowCommandRef(false)} />
      )}

      {/* Post-Level Diagnostic Debrief Modal */}
      {debriefScenario && debriefProgress?.score && (
        <DebriefModal
          scenario={debriefScenario}
          score={debriefProgress.score}
          hasNextScenario={
            debriefScenario.id !== DEMO_SCENARIO.id &&
            debriefScenario.number < SCENARIOS.length
          }
          isFinalCase={debriefScenario.number === SCENARIOS.length}
          isDemo={debriefScenario.id === DEMO_SCENARIO.id}
          cumulativeScore={cumulativeScore}
          totalCases={SCENARIOS.length}
          onClose={() => setDebriefScenarioId(null)}
          onNextScenario={() => {
            if (debriefScenario.id === DEMO_SCENARIO.id) {
              handleExitDemoToCase1();
              return;
            }
            const next = SCENARIOS.find((s) => s.number === debriefScenario.number + 1);
            setDebriefScenarioId(null);
            if (next) {
              handleSelectScenario(next.id);
            }
          }}
          onOpenCaseFile={() => {
            setDebriefScenarioId(null);
            setActiveView('casefile');
          }}
          onViewFinalScore={() => {
            setDebriefScenarioId(null);
            setActiveView('results');
          }}
        />
      )}
    </div>
  );
}
