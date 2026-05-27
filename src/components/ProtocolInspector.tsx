/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  KeyRound,
  ShieldCheck,
  Zap,
  CheckCircle,
  HelpCircle,
  Lock,
  Compass,
  Link2,
  FileCode2
} from "lucide-react";
import { ConnectionState, PeerSession } from "../types";

interface ProtocolInspectorProps {
  connectionState: ConnectionState;
  activePeer: PeerSession | null;
  ownPublicKeyBase64: string;
  ownPrivateKey: CryptoKey | null;
}

export const ProtocolInspector: React.FC<ProtocolInspectorProps> = ({
  connectionState,
  activePeer,
  ownPublicKeyBase64,
  ownPrivateKey,
}) => {
  const getStepState = (stepIndex: number) => {
    switch (connectionState) {
      case "DISCONNECTED":
        return stepIndex === 1 ? "active" : "pending";
      case "SCANNING":
        return stepIndex === 1 ? "active" : "pending";
      case "CONNECTING":
        return stepIndex === 2 ? "active" : stepIndex < 2 ? "completed" : "pending";
      case "CONNECTED":
        return stepIndex === 3 ? "active" : stepIndex < 3 ? "completed" : "pending";
      case "KEY_EXCHANGE":
        return stepIndex === 4 ? "active" : stepIndex < 4 ? "completed" : "pending";
      case "ENCRYPTED_SESSION":
        return stepIndex <= 5 ? "completed" : "pending";
      default:
        return "pending";
    }
  };

  const getStepClass = (status: "pending" | "active" | "completed") => {
    if (status === "completed") return "border-emerald-500/40 bg-emerald-950/20 text-emerald-400";
    if (status === "active") return "border-cyan-500 bg-cyan-950/30 text-cyan-400 font-bold animate-pulse";
    return "border-slate-800 bg-slate-900/30 text-slate-500";
  };

  const formatKeySlice = (keyStr: string) => {
    if (!keyStr) return "N/A - Generating Curve Keys...";
    return `${keyStr.slice(0, 16)}...${keyStr.slice(-16)}`;
  };

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 flex flex-col gap-5 h-full overflow-y-auto" id="protocol-inspector-component">
      {/* Handshake Stepper Visualizer */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="text-cyan-400 w-4.5 h-4.5" />
          <h3 className="text-xs font-semibold text-slate-200">GATT GATT-Security Pairing Protocol</h3>
        </div>

        <div className="flex flex-col gap-2 font-mono text-[11px]">
          {/* Step 1: Broadcaster */}
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${getStepClass(getStepState(1))}`}>
            <span className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">1</span>
              BLE Advertise & Discovery
            </span>
            <span>{connectionState === "DISCONNECTED" ? "Searching" : "Done"}</span>
          </div>

          {/* Step 2: Connection */}
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${getStepClass(getStepState(2))}`}>
            <span className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">2</span>
              GATT Service Connection
            </span>
            <span>{connectionState === "CONNECTING" ? "Handshaking" : connectionState === "DISCONNECTED" || connectionState === "SCANNING" ? "Idle" : "Connected"}</span>
          </div>

          {/* Step 3: EC Swap */}
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${getStepClass(getStepState(3))}`}>
            <span className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">3</span>
              NIST P-256 Public Key Swap
            </span>
            <span>{connectionState === "CONNECTED" || connectionState === "KEY_EXCHANGE" ? "Swapping" : (connectionState === "ENCRYPTED_SESSION" ? "Exchanged" : "Idle")}</span>
          </div>

          {/* Step 4: AES Synthesis */}
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${getStepClass(getStepState(4))}`}>
            <span className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">4</span>
              AES-256-GCM Key Derivation
            </span>
            <span>{connectionState === "KEY_EXCHANGE" ? "Synthesizing" : (connectionState === "ENCRYPTED_SESSION" ? "Derived" : "Idle")}</span>
          </div>

          {/* Step 5: Verification */}
          <div className={`p-2.5 rounded-lg border flex items-center justify-between ${getStepClass(getStepState(5))}`}>
            <span className="flex items-center gap-2">
              <span className="text-[10px] bg-slate-950 px-1.5 py-0.2 rounded border border-slate-800">5</span>
              E2EE Security Lock Verified
            </span>
            <span>{connectionState === "ENCRYPTED_SESSION" ? "Secure Lock" : "Unverified"}</span>
          </div>
        </div>
      </div>

      {/* Cryptographic Values Inspector Card */}
      <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <KeyRound className="text-yellow-400 w-4 h-4" />
          <h3 className="text-xs font-semibold text-slate-200">Local Safe-Store Registers</h3>
        </div>

        <div className="space-y-4 font-mono text-[10px]">
          {/* NIST Curve Type */}
          <div className="flex justify-between items-center bg-slate-950 px-2.5 py-2 rounded border border-slate-900">
            <span className="text-slate-500">Elliptic Curve Parameter:</span>
            <span className="text-cyan-400 font-bold">NIST-P256-ECDH (SEC1)</span>
          </div>

          {/* Own Private Key State */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-500 text-[9px]">
              <span>Private ECDH Key Ring:</span>
              <span className="text-emerald-400 font-bold">Encrypted in browser VM Memory</span>
            </div>
            <div className="bg-slate-950 px-2.5 py-2 rounded text-slate-400 break-all border border-slate-900/80 leading-snug">
              {ownPrivateKey ? "•••••••• REAL PRIVATE KEY (NON-EXTRACTABLE FOR SECURITY SANITY) ••••••••" : "Uninitialized Keyrings"}
            </div>
          </div>

          {/* Own Public Key */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-slate-500 text-[9px]">
              <span>Advertised SPKI Public Key (Base64):</span>
              <span className="text-cyan-400">Extractable & Exported</span>
            </div>
            <div className="bg-slate-950 px-2.5 py-2 rounded text-cyan-300 break-all border border-slate-900/80 divide-y leading-snug">
              {formatKeySlice(ownPublicKeyBase64)}
            </div>
          </div>

          {/* Peer Public Key */}
          <div className="space-y-1">
            <div className="flex justify-between text-slate-500 text-[9px]">
              <span>Peer Received Public Key (Base64 SPKI):</span>
              {activePeer ? <span className="text-emerald-400 flex items-center gap-0.5">✔ Captured</span> : <span className="text-rose-400">✖ Missing</span>}
            </div>
            <div className={`bg-slate-950 px-2.5 py-2 rounded break-all border border-slate-900/80 leading-snug ${activePeer ? "text-amber-300" : "text-slate-600 italic"}`}>
              {activePeer ? formatKeySlice(activePeer.publicKeyBase64) : "Awaiting key swap packet..."}
            </div>
          </div>
        </div>
      </div>

      {/* Info Card explaining E2EE Security Model */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 flex gap-3 text-xs">
        <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
        <div className="flex-1 space-y-1.5 text-slate-400 leading-normal">
          <h4 className="font-semibold text-slate-200">How End-to-End Encryption works here</h4>
          <p className="text-[10px]">
            1. <strong>Key Agreement:</strong> Elliptic-Curve Diffie-Hellman allows both nodes to swap <em>public</em> curves and derive a shared 256-bit AES master key *without* ever transmitting the master key itself over the air.
          </p>
          <p className="text-[10px]">
            2. <strong>Perfect Cipher:</strong> Each message is encrypted with <strong>AES-GCM (Galois/Counter Mode)</strong> using unique, never-repeated initialization vectors (IVs).
          </p>
          <p className="text-[10px]">
            3. <strong>Integrity Assertions:</strong> Eavesdroppers intercepting the radio traffic can only observe ciphertext hex garbage. Any signal modifications fail decryption instantly!
          </p>
        </div>
      </div>
    </div>
  );
};
