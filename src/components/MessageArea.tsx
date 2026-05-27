/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Lock,
  Unlock,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Expand,
  Info,
  Sliders,
  AlertTriangle,
  Flame,
  HelpCircle
} from "lucide-react";
import { Message, PeerSession, ConnectionState } from "../types";

interface MessageAreaProps {
  connectionState: ConnectionState;
  activePeer: PeerSession | null;
  messages: Message[];
  onSendMessage: (text: string) => void;
  onInjectNoise: (msgId: string) => void;
  onRegenerateKeys: () => void;
}

export const MessageArea: React.FC<MessageAreaProps> = ({
  connectionState,
  activePeer,
  messages,
  onSendMessage,
  onInjectNoise,
  onRegenerateKeys,
}) => {
  const [inputText, setInputText] = useState("");
  const [showSafetyNumbers, setShowSafetyNumbers] = useState(false);
  const [inspectedMessageId, setInspectedMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || connectionState !== "ENCRYPTED_SESSION") return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const getSystemBannerMessage = () => {
    switch (connectionState) {
      case "DISCONNECTED":
        return "Offline. Establish a Web Bluetooth GATT connection to launch cryptography channels.";
      case "SCANNING":
        return "Scanning radio frequencies... Discovering cryptographic advertisements.";
      case "CONNECTING":
        return "Initiating RF GATT Service connection protocol...";
      case "CONNECTED":
        return "PHY connection active. Initiating Elliptic Curve Diffie-Hellman key agreement...";
      case "KEY_EXCHANGE":
        return "Exchanging NIST P-256 SPKI Public Keys. Synthesizing session keys...";
      case "ENCRYPTED_SESSION":
        return "AES-256-GCM End-To-End Encrypted Session Established securely.";
      default:
        return "";
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden" id="message-area-component">
      {/* Session Secure Header */}
      <div className="bg-slate-900 border-b border-slate-800/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" id="chat-header">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl border ${
              connectionState === "ENCRYPTED_SESSION"
                ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse"
            }`}
          >
            {connectionState === "ENCRYPTED_SESSION" ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-100">
                {activePeer ? `Link with ${activePeer.name}` : "BLE Radios Idle"}
              </h2>
              {connectionState === "ENCRYPTED_SESSION" && (
                <span className="bg-emerald-500/10 text-[9px] font-mono text-emerald-400 px-1.5 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                  <Lock className="w-2 h-2" /> E2EE Active
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
              {activePeer ? `Peer MAC: ${activePeer.mac}` : "Establish connection to send secure data packets"}
            </p>
          </div>
        </div>

        {activePeer && connectionState === "ENCRYPTED_SESSION" && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSafetyNumbers(!showSafetyNumbers)}
              className="text-xs bg-slate-800 hover:bg-slate-700/80 text-cyan-400 px-3 py-1.5 rounded-lg border border-slate-700/50 transition-all font-medium"
              id="safety-number-toggle-btn"
            >
              Verify Safety Numbers
            </button>
            <button
              onClick={onRegenerateKeys}
              className="text-xs bg-red-950/20 hover:bg-red-950/40 text-red-400 px-2.5 py-1.5 rounded-lg border border-red-900/30 transition-all font-mono"
              title="Force break symmetric key sync to simulate cryptographic drift"
            >
              Rotate Key
            </button>
          </div>
        )}
      </div>

      {/* Security Fingerprint Matcher Overlay */}
      {showSafetyNumbers && activePeer && (
        <div className="bg-slate-900 border-b border-cyan-500/20 p-4 shrink-0 transition-all" id="safety-numbers-panel">
          <div className="flex items-start justify-between mb-3 text-xs">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold text-slate-200">E2EE Cryptographic Safety Numbers</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Curve: NIST P-256 SHA256</span>
          </div>

          <p className="text-[10px] text-slate-400 leading-relaxed mb-3">
            To prevent Man-in-the-Middle (MITM) wiretapping, ensure these 25 digits match exactly with what is appearing on your nearby peer's screen.
          </p>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center my-2 select-all font-mono font-bold tracking-widest text-lg text-emerald-400">
            {activePeer.fingerprint || "CALCULATING PROXY FINGERPRINT..."}
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2">
            <span>Verified securely offline via BLE GATT protocol.</span>
            <button onClick={() => setShowSafetyNumbers(false)} className="text-cyan-500 font-semibold hover:underline">
              Dismiss Verification
            </button>
          </div>
        </div>
      )}

      {/* Protocol Banner */}
      <div className="bg-slate-900/40 text-[10.5px] font-mono px-4 py-2 border-b border-slate-900/80 text-slate-400 flex items-center justify-between">
        <span className="truncate flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          {getSystemBannerMessage()}
        </span>
        <span className="shrink-0 text-slate-500 text-[10px]">E2EE Hub</span>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 min-h-[220px]" id="messages-container">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-600 gap-2.5">
            <Lock className="w-10 h-10 text-slate-700/80" />
            <div className="text-xs font-semibold text-slate-400">Secure AES-GCM Encrypted Channel</div>
            <p className="text-[10px] text-slate-500 max-w-sm leading-relaxed">
              No transmission logs yet. Encrypt and dispatch messages in real-time. Over-the-air BLE packets remain cryptographically opaque to eavesdroppers.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isInspected = inspectedMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] sm:max-w-[75%] gap-1 ${
                  msg.isIncoming ? "self-start" : "self-end items-end"
                }`}
                id={`msg-bubble-${msg.id}`}
              >
                {/* Meta line */}
                <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-500">
                  <span className="font-semibold text-slate-400">{msg.senderName}</span>
                  <span>•</span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                  {msg.tampered && (
                    <span className="bg-red-500/10 text-red-400 border border-red-500/20 px-1 py-0.2 rounded text-[8px] flex items-center gap-0.5">
                      <Flame className="w-2.5 h-2.5" /> Corrupted Packet
                    </span>
                  )}
                </div>

                {/* Message Bubble Body */}
                <div
                  className={`p-3 rounded-2xl relative group pb-2 ${
                    msg.decryptionFailed
                      ? "bg-rose-950/20 border border-rose-500/50 text-rose-300 rounded-tl-none"
                      : msg.isIncoming
                      ? "bg-slate-900 text-slate-100 rounded-tl-none border border-slate-800/50"
                      : "bg-cyan-950/30 text-slate-100 rounded-tr-none border border-cyan-800/40"
                  }`}
                >
                  {/* Encrypted lock icon on success */}
                  {!msg.decryptionFailed && (
                    <span className="absolute -top-1 -right-1 text-[8px] bg-slate-950 text-emerald-400 border border-emerald-500/30 w-4 h-4 rounded-full flex items-center justify-center shadow-lg">
                      <Lock className="w-20.5 h-2" />
                    </span>
                  )}

                  {/* Body Text */}
                  {msg.decryptionFailed ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 animate-bounce" />
                        GCM SYNTACTIC AUTH FAILURE
                      </div>
                      <p className="font-mono text-[9.5px] break-all leading-relaxed p-1.5 bg-rose-950/30 text-rose-400/80 rounded border border-rose-950">
                        {msg.ciphertextHex.slice(0, 80)}... [Tag verification failed. Spliced payload checksum mismatch. E2EE blocked MITM injection attempt]
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs leading-relaxed text-slate-100">{msg.cleartext}</p>
                  )}

                  {/* Action buttons inside bubble */}
                  <div className="flex items-center gap-2 mt-2 pt-1 border-t border-slate-800/30 text-[9px] font-mono">
                    <button
                      onClick={() => setInspectedMessageId(isInspected ? null : msg.id)}
                      className="text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
                    >
                      <Expand className="w-2.5 h-2.5" /> Inspect Packet
                    </button>
                    {!msg.decryptionFailed && msg.isIncoming && (
                      <button
                        onClick={() => onInjectNoise(msg.id)}
                        className="text-amber-500 hover:text-amber-400 flex items-center gap-0.5"
                        title="Inject electronic radio interference into this packet before encryption to verify AES-GCM tags block TAMPER"
                      >
                        <Sliders className="w-2.5 h-2.5" /> Inject Noise (MITM)
                      </button>
                    )}
                  </div>
                </div>

                {/* Packet breakdown sub-card (Dynamic visual validation) */}
                {isInspected && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 w-full text-[10px] font-mono mt-1 text-slate-300 flex flex-col gap-2 shadow-lg animate-fadeIn">
                    <div className="text-[9px] uppercase tracking-wider text-cyan-400 font-bold border-b border-slate-800 pb-1">
                      BLE Transmitted Frame Info
                    </div>
                    <div className="flex justify-between items-center bg-slate-950 p-1.5 rounded">
                      <span className="text-slate-500">Method:</span>
                      <span className="text-emerald-400">ECDH P-256 + AES-GCM-256</span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-500 text-[9px]">GCM Init Vector (IV Hex):</span>
                      <code className="bg-slate-950 px-1.5 py-1 rounded text-amber-300 break-all leading-tight text-[9px]">
                        {msg.ivHex || "Unavailable"}
                      </code>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-500 text-[9px]">OTR Ciphertext Base64 (Hex Packet representation):</span>
                      <code className="bg-slate-950 px-1.5 py-1 rounded text-cyan-300 break-all leading-tight text-[9px]">
                        {msg.ciphertextHex || "Truncated Payload"}
                      </code>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-500 text-[9px]">Active Handshake Fingerprint Context:</span>
                      <code className="bg-slate-950 px-1.5 py-1 rounded text-slate-400 text-[9px]">
                        {msg.fingerprint}
                      </code>
                    </div>

                    <div className="text-[9px] text-slate-500 leading-normal flex gap-1 items-start mt-1">
                      <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>
                        Notice: Since AES-GCM includes security authentication tags, any modification of a single bit of IV, ciphertext, or key results in decryption failure, rejecting malicious eavesdroppers.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls panel */}
      <div className="p-3.5 bg-slate-900 border-t border-slate-800/80">
        <form onSubmit={handleSubmit} className="flex gap-2.5 items-center">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-3 flex items-center pr-3 pointer-events-none">
              {connectionState === "ENCRYPTED_SESSION" ? (
                <Lock className="w-4 h-4 text-emerald-400" />
              ) : (
                <Unlock className="w-4 h-4 text-slate-500" />
              )}
            </span>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={connectionState !== "ENCRYPTED_SESSION"}
              placeholder={
                connectionState === "ENCRYPTED_SESSION"
                  ? "Type secure BLE packet data here..."
                  : "Requires connected and verified BLE node..."
              }
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-100 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-slate-600"
              id="chat-message-input"
            />
          </div>

          <button
            type="submit"
            disabled={connectionState !== "ENCRYPTED_SESSION" || !inputText.trim()}
            className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 disabled:bg-slate-800 disabled:text-slate-500 p-2.5 rounded-xl transition-all cursor-pointer font-bold shrink-0 flex items-center justify-center"
            id="chat-send-btn"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
