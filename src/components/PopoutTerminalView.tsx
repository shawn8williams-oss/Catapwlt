import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, Terminal } from 'lucide-react';
import { MachineState, TerminalLine } from '../types/game';
import { WindowsTerminal } from './WindowsTerminal';

export const TERMINAL_SYNC_CHANNEL = 'faultline_terminal_sync';

export interface TerminalSyncStateMessage {
  type: 'STATE_SYNC';
  machine: MachineState;
  lines: TerminalLine[];
  commandHistory: string[];
  isStreaming: boolean;
  scenarioCode: string;
  scenarioTitle: string;
}

export type TerminalSyncMessage =
  | TerminalSyncStateMessage
  | { type: 'POPOUT_READY' }
  | { type: 'POPOUT_CLOSED' }
  | { type: 'RECALL_CLOSE' }
  | { type: 'RUN_COMMAND'; command: string }
  | { type: 'CANCEL_STREAM' }
  | { type: 'CLEAR_TERMINAL' };

export function PopoutTerminalView() {
  const [synced, setSynced] = useState<TerminalSyncStateMessage | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    document.title = 'FAULT//LINE — Command Prompt';
    if (typeof BroadcastChannel === 'undefined') return;

    const ch = new BroadcastChannel(TERMINAL_SYNC_CHANNEL);
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<TerminalSyncMessage>) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'STATE_SYNC') {
        setSynced(msg);
      } else if (msg.type === 'RECALL_CLOSE') {
        window.close();
      }
    };

    ch.postMessage({ type: 'POPOUT_READY' } satisfies TerminalSyncMessage);

    const handleBeforeUnload = () => {
      ch.postMessage({ type: 'POPOUT_CLOSED' } satisfies TerminalSyncMessage);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      ch.postMessage({ type: 'POPOUT_CLOSED' } satisfies TerminalSyncMessage);
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const handleReturnToMain = () => {
    channelRef.current?.postMessage({ type: 'POPOUT_CLOSED' } satisfies TerminalSyncMessage);
    window.close();
  };

  return (
    <div className="flex h-screen flex-col bg-[#0B0F17] text-[#E8EEF6]">
      <header className="flex items-center justify-between gap-4 border-b border-[#232D3F] bg-[#111722] px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="font-display text-sm font-bold text-[#F8FAFC] whitespace-nowrap">
            FAULT//LINE
          </span>
          {synced && (
            <>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="truncate font-mono text-xs text-[#94A3B8]">
                {synced.scenarioCode} — {synced.scenarioTitle}
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleReturnToMain}
          className="inline-flex items-center gap-1.5 rounded border border-[#2A364B] bg-[#0D131D] px-3 py-1.5 text-xs font-medium text-amber-400 transition-colors hover:bg-[#192233] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dock Back to Workspace</span>
        </button>
      </header>

      <main className="flex flex-1 flex-col p-3 overflow-hidden">
        {synced ? (
          <WindowsTerminal
            machine={synced.machine}
            lines={synced.lines}
            commandHistory={synced.commandHistory}
            isStreaming={synced.isStreaming}
            onRunCommand={(command) =>
              channelRef.current?.postMessage({ type: 'RUN_COMMAND', command } satisfies TerminalSyncMessage)
            }
            onCancelStream={() =>
              channelRef.current?.postMessage({ type: 'CANCEL_STREAM' } satisfies TerminalSyncMessage)
            }
            onClearTerminal={() =>
              channelRef.current?.postMessage({ type: 'CLEAR_TERMINAL' } satisfies TerminalSyncMessage)
            }
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-[#232D3F] bg-[#080B11] p-8 text-center">
            <Terminal className="h-8 w-8 text-amber-400" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-semibold text-[#F8FAFC]">
              Connecting to FAULT//LINE Workspace…
            </p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#94A3B8]">
              Keep your main FAULT//LINE browser tab open. This detached Command Prompt stays live-synced with your active ticket.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
