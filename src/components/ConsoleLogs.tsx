/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Terminal, Trash2, ArrowUpDown, Cpu } from "lucide-react";
import { ConnectionLog } from "../types";

interface ConsoleLogsProps {
  logs: ConnectionLog[];
  onClear: () => void;
}

export const ConsoleLogs: React.FC<ConsoleLogsProps> = ({ logs, onClear }) => {
  const getLogStyle = (type: ConnectionLog["type"]) => {
    switch (type) {
      case "success":
        return { text: "text-emerald-400", bg: "bg-emerald-950/20 border-emerald-900/30", label: "GATT-OK" };
      case "error":
        return { text: "text-red-400", bg: "bg-red-950/20 border-red-900/30", label: "CRYP-ERR" };
      case "warn":
        return { text: "text-amber-400", bg: "bg-amber-950/20 border-amber-900/30", label: "RF-WARN" };
      case "tx":
        return { text: "text-cyan-400", bg: "bg-cyan-950/10 border-cyan-900/20", label: "BLE-TX" };
      case "rx":
        return { text: "text-fuchsia-400", bg: "bg-fuchsia-950/10 border-fuchsia-900/20", label: "BLE-RX" };
      default:
        return { text: "text-slate-400", bg: "bg-slate-900 border-slate-800/80", label: "SYSTEM" };
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-xl p-4 flex flex-col gap-3 h-full" id="gate-logs-panel">
      <div className="flex items-center justify-between border-b border-slate-900 pb-2">
        <div className="flex items-center gap-2">
          <Terminal className="text-cyan-400 w-4 h-4" />
          <h4 className="text-xs font-semibold text-slate-200">GATT Event Diagnostics</h4>
        </div>
        <button
          onClick={onClear}
          disabled={logs.length === 0}
          className="text-[10px] text-slate-500 hover:text-rose-400 transition-colors inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <Trash2 className="w-3 h-3" /> Clear Console
        </button>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[160px] sm:max-h-none font-mono text-[9px] flex flex-col gap-1.5 scrollbar-thin scrollbar-thumb-slate-800">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-slate-600 gap-1 italic">
            <Cpu className="w-5 h-5 opacity-40 text-slate-600" />
            <span>Connection Event buffer empty.</span>
          </div>
        ) : (
          logs.map((log) => {
            const style = getLogStyle(log.type);
            return (
              <div
                key={log.id}
                className={`py-1 px-2 rounded border flex flex-col gap-0.5 leading-normal ${style.bg}`}
              >
                <div className="flex items-center gap-1.5 justify-between">
                  <span className={`font-bold ${style.text}`}>[{style.label}]</span>
                  <span className="text-[8px] text-slate-500 font-normal">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: false,
                    })}
                  </span>
                </div>
                <div className="text-slate-300 break-words leading-relaxed">{log.message}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
