/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Bluetooth,
  BluetoothSearching,
  Shield,
  ShieldCheck,
  Smartphone,
  Info,
  HelpCircle,
  TrendingDown,
  BookOpen,
  VolumeX,
  X,
  Users,
  Layers,
  Sparkles,
  Wifi,
  Terminal,
  Lock,
  Activity,
  User
} from "lucide-react";
import { useBluetoothNode } from "./hooks/useBluetoothNode";
import { BluetoothScanner } from "./components/BluetoothScanner";
import { MessageArea } from "./components/MessageArea";
import { ProtocolInspector } from "./components/ProtocolInspector";
import { ConsoleLogs } from "./components/ConsoleLogs";

export default function App() {
  const [isDualSimulator, setIsDualSimulator] = useState(true);
  const [showRealBluetoothExplanation, setShowRealBluetoothExplanation] = useState(false);

  // Initialize both nodes for the Dual Simulator Workspace.
  // When Dual Mode is deactivated, Node Alpha is the primary local user's device.
  const nodeAlpha = useBluetoothNode("alpha", "Alpha Peer (Local Node)");
  const nodeBeta = useBluetoothNode("beta", "Beta Peer (Remote Node)");

  // Check if browser has real Web Bluetooth Support
  const [realBluetoothStatus, setRealBluetoothStatus] = useState<"unsupported" | "locked" | "available">("available");

  useEffect(() => {
    if (!(navigator as any).bluetooth) {
      setRealBluetoothStatus("unsupported");
    } else {
      setRealBluetoothStatus("available");
    }
  }, []);

  const handleRequestRealBluetooth = (node: ReturnType<typeof useBluetoothNode>) => {
    if (!(navigator as any).bluetooth) {
      node.addLog(
        "error",
        "Web Bluetooth API is unsupported in this browser/frame context. (Supported natively in desktop Google Chrome, Chromium Edge, and Opera on SSL secure origins)."
      );
      setShowRealBluetoothExplanation(true);
      return;
    }

    node.addLog("info", "Requesting browser Web Bluetooth hardware coupling interface...");
    (navigator as any).bluetooth
      .requestDevice({
        acceptAllDevices: true,
        optionalServices: ["0000180a-0000-1000-8000-00805f9b34fb"], // Standard BLE Device Information Profile
      })
      .then((device) => {
        node.addLog(
          "success",
          `Web Bluetooth paired successfully! Hardware name: "${device.name || "Unknown Beacon"}", BleAddressID: ${device.id}`
        );
      })
      .catch((err) => {
        node.addLog(
          "warn",
          `GATT Hardware Coupling aborted: ${err.message}. Providing simulated dual sandboxed nodes below for instant local E2EE tests.`
        );
        setShowRealBluetoothExplanation(true);
      });
  };

  // Helper component to render Single Phone Emulator for Dual Mode
  const PhoneEmulator = ({
    node,
    phoneName,
    statusColor,
  }: {
    node: ReturnType<typeof useBluetoothNode>;
    phoneName: string;
    statusColor: string;
  }) => {
    const [activeTab, setActiveTab] = useState<"scan" | "chat" | "crypto" | "logs">("scan");
    const hasUnread = node.messages.length > 0 && activeTab !== "chat";

    return (
      <div className="flex flex-col bg-slate-950 border-4 border-slate-800 rounded-[32px] overflow-hidden shadow-2xl relative h-[720px] max-w-[390px] w-full mx-auto" id={`phone-frame-${phoneName.toLowerCase()}`}>
        {/* Dynamic status screen notch / Island */}
        <div className="bg-slate-900 h-6 w-full pt-1 flex items-center justify-between px-6 text-[9px] text-slate-500 font-mono select-none">
          <span>12:00 UTC</span>
          <div className="w-24 h-4 bg-black rounded-full flex items-center justify-center border border-slate-800 text-[8px] tracking-widest text-[#50d71e] font-bold">
            BLE LINK
          </div>
          <div className="flex items-center gap-1">
            <Wifi className="w-3 h-3 text-cyan-400" />
            <Activity className="w-2.5 h-2.5 text-emerald-400" />
          </div>
        </div>

        {/* Small internal device title header */}
        <div className="bg-slate-900/60 border-b border-slate-900 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Smartphone className={`w-4 h-4 ${statusColor}`} />
            <span className="text-xs font-semibold text-slate-200">{node.ownName || phoneName}</span>
          </div>
          <span className="text-[9px] font-mono bg-slate-850 px-2 py-0.5 rounded text-slate-400 border border-slate-800">
            {node.ownMac}
          </span>
        </div>

        {/* Dynamic Inner Tab Viewport */}
        <div className="flex-1 overflow-hidden p-3 bg-slate-900/40">
          {activeTab === "scan" && (
            <div className="h-full overflow-y-auto">
              <BluetoothScanner
                connectionState={node.connectionState}
                discoveredDevices={node.discoveredDevices}
                activePeer={node.activePeer}
                onConnect={node.connectToDevice}
                onDisconnect={node.disconnectPeer}
                onScanToggle={node.toggleScanning}
                isScanning={node.isScanning}
                ownName={node.ownName}
                ownMac={node.ownMac}
                onOwnNameChange={node.setOwnName}
                realBluetoothStatus={realBluetoothStatus}
                onRequestRealBluetooth={() => handleRequestRealBluetooth(node)}
              />
            </div>
          )}

          {activeTab === "chat" && (
            <div className="h-full">
              <MessageArea
                connectionState={node.connectionState}
                activePeer={node.activePeer}
                messages={node.messages}
                onSendMessage={node.sendSecureMessage}
                onInjectNoise={node.injectNoiseInPayload}
                onRegenerateKeys={node.triggerKeyMismatches}
              />
            </div>
          )}

          {activeTab === "crypto" && (
            <div className="h-full overflow-y-auto">
              <ProtocolInspector
                connectionState={node.connectionState}
                activePeer={node.activePeer}
                ownPublicKeyBase64={node.publicKeyBase64}
                ownPrivateKey={node.keyPair ? node.keyPair.privateKey : null}
              />
            </div>
          )}

          {activeTab === "logs" && (
            <div className="h-full">
              <ConsoleLogs logs={node.logs} onClear={() => {}} />
            </div>
          )}
        </div>

        {/* Device Bottom Tab bar */}
        <div className="bg-slate-950 border-t border-slate-900/60 grid grid-cols-4 p-2 text-center text-[10px] font-medium">
          <button
            onClick={() => setActiveTab("scan")}
            className={`py-1.5 flex flex-col items-center gap-1 transition-all capitalize ${
              activeTab === "scan" ? "text-cyan-400 font-bold" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Bluetooth className="w-4 h-4" />
            <span>Scan</span>
          </button>

          <button
            onClick={() => setActiveTab("chat")}
            className={`py-1.5 flex flex-col items-center gap-1 transition-all relative ${
              activeTab === "chat" ? "text-emerald-400 font-bold" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>CryptSpace</span>
            {hasUnread && (
              <span className="absolute top-1.5 right-6 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("crypto")}
            className={`py-1.5 flex flex-col items-center gap-1 transition-all capitalize ${
              activeTab === "crypto" ? "text-yellow-500 font-bold" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Security</span>
          </button>

          <button
            onClick={() => setActiveTab("logs")}
            className={`py-1.5 flex flex-col items-center gap-1 transition-all capitalize ${
              activeTab === "logs" ? "text-fuchsia-400 font-bold" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>PHY logs</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0C1015] text-slate-100 flex flex-col font-sans select-none antialiased selection:bg-cyan-500/30 selection:text-cyan-300 pb-10" id="main-app">
      {/* Upper Navigation Strip */}
      <header className="bg-slate-900 border-b border-slate-800 py-3.5 px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4" id="app-header-strip">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 border border-cyan-400/20 p-2 rounded-xl text-cyan-400 shadow-inner">
            <Bluetooth className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold tracking-tight text-white uppercase">
                BLE Offline Crypt Space
              </h1>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                E2EE NIST-P256
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Secure, offline proximity-based chats with Web Subtle Elliptic-Curve Diffie-Hellman protocols.
            </p>
          </div>
        </div>

        {/* Workspace Mode switchers */}
        <div className="flex items-center gap-2" id="workspace-mode-selector">
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center">
            <button
              onClick={() => setIsDualSimulator(true)}
              className={`text-xs px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                isDualSimulator
                  ? "bg-cyan-500 text-slate-950 shadow-md font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              id="dual-mode-toggle"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Dual Node Workspace
            </button>
            <button
              onClick={() => setIsDualSimulator(false)}
              className={`text-xs px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                !isDualSimulator
                  ? "bg-cyan-500 text-slate-950 shadow-md font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              id="single-mode-toggle"
            >
              <Users className="w-3.5 h-3.5" />
              Multi-Tab Testing Link
            </button>
          </div>
        </div>
      </header>

      {/* Main container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 mt-6">
        {/* Real Web Bluetooth Troubleshooting Explanation Dialog */}
        {showRealBluetoothExplanation && (
          <div className="bg-slate-900 border border-amber-500/30 p-4 rounded-2xl mb-6 text-xs text-slate-300 leading-relaxed max-w-4xl mx-auto relative animate-fadeIn" id="ble-troubleshoot-alert">
            <button
              onClick={() => setShowRealBluetoothExplanation(false)}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-bold text-slate-100 text-sm">GATT Hardware Bridge Troubleshooting</h3>
                <p>
                  You clicked the physical <code>navigator.bluetooth.requestDevice()</code> button. In standard testing sandboxes, direct local BLE hardware pairing may abort because:
                </p>
                <ol className="list-decimal list-inside space-y-1 bg-slate-950/40 p-2.5 rounded border border-slate-800 font-mono text-[10px]">
                  <li>
                    <strong>Origin Restrictions:</strong> Browsers prohibit Web Bluetooth unless executed directly on top-level SSL (HTTPS) frames. Standard embedded iframes cannot invoke it.
                  </li>
                  <li>
                    <strong>Browser Flags:</strong> You may need to enable experimental parameters inside Chrome. Visit <code>chrome://flags/#enable-web-bluetooth</code> and switch to Enabled.
                  </li>
                  <li>
                    <strong>GATT Profile Specification:</strong> Real Bluetooth connections query designated Service UUIDs. You can pair custom microcontrollers (like ESP32/Arduino) by advertising compatible services.
                  </li>
                </ol>
                <p className="text-[10px] text-emerald-400">
                  ✔ <strong>Solution:</strong> Use our <strong>Dual Node Workspace</strong> (set above) to simulate identical offline curves, key agreements, and symmetric secure messaging inside this same frame!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Layout views */}
        {isDualSimulator ? (
          /* Dual Phone Emulator viewports */
          <div className="space-y-6">
            <div className="bg-slate-900/30 border border-slate-800/80 p-4 rounded-xl text-center text-xs text-slate-400 max-w-3xl mx-auto leading-normal">
              <span className="text-cyan-400 font-bold flex justify-center items-center gap-1.5 mb-1 text-[13px]">
                <Sparkles className="w-4 h-4 text-amber-400 animate-spin" /> Sandboxed Diffie-Hellman Simulation Environment
              </span>
              Below, two independent logical Bluetooth nodes run in this tab. Turn scanning on 
              <strong> BOTH</strong> phones, click <strong>Connect</strong>, swap P-256 SPKI public curves, and witness real end-to-end encrypted AES-GCM data transmission.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center justify-center max-w-4xl mx-auto" id="emulators-container">
              <div className="w-full flex justify-center">
                <PhoneEmulator
                  node={nodeAlpha}
                  phoneName="Alpha Node"
                  statusColor="text-cyan-400"
                />
              </div>
              <div className="w-full flex justify-center">
                <PhoneEmulator
                  node={nodeBeta}
                  phoneName="Beta Node"
                  statusColor="text-pink-400"
                />
              </div>
            </div>
          </div>
        ) : (
          /* Full Screen Single Console view for multi-tab testing over real BroadcastChannel */
          <div className="flex flex-col gap-6 animate-fadeIn">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-xs text-slate-400 leading-normal flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-cyan-400 shrink-0" />
                <span>
                  <strong>Multi-Tab Offline Pairing Node:</strong> Copy this browser window url and open it in a separate tab, sidebar, or side-by-side window! The distinct tabs will detect each other, establish ECDH exchange channels via <code>BroadcastChannel</code>, and execute offline E2EE messaging.
                </span>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold px-3 py-1.5 rounded-lg text-[11px] transition-all shrink-0 cursor-pointer"
              >
                Copy Local Peer URL
              </button>
            </div>

            {/* Premium Bento Grid Consoles */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]" id="bento-console-layout">
              {/* Col 1: Scan Node Details */}
              <div className="lg:col-span-4 flex flex-col gap-6">
                <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800 h-full flex flex-col justify-between">
                  <BluetoothScanner
                    connectionState={nodeAlpha.connectionState}
                    discoveredDevices={nodeAlpha.discoveredDevices}
                    activePeer={nodeAlpha.activePeer}
                    onConnect={nodeAlpha.connectToDevice}
                    onDisconnect={nodeAlpha.disconnectPeer}
                    onScanToggle={nodeAlpha.toggleScanning}
                    isScanning={nodeAlpha.isScanning}
                    ownName={nodeAlpha.ownName}
                    ownMac={nodeAlpha.ownMac}
                    onOwnNameChange={nodeAlpha.setOwnName}
                    realBluetoothStatus={realBluetoothStatus}
                    onRequestRealBluetooth={() => handleRequestRealBluetooth(nodeAlpha)}
                  />
                </div>
              </div>

              {/* Col 2: Chat Area */}
              <div className="lg:col-span-5 flex flex-col">
                <MessageArea
                  connectionState={nodeAlpha.connectionState}
                  activePeer={nodeAlpha.activePeer}
                  messages={nodeAlpha.messages}
                  onSendMessage={nodeAlpha.sendSecureMessage}
                  onInjectNoise={nodeAlpha.injectNoiseInPayload}
                  onRegenerateKeys={nodeAlpha.triggerKeyMismatches}
                />
              </div>

              {/* Col 3: Security & Diagnosis logs */}
              <div className="lg:col-span-3 flex flex-col gap-6">
                <div className="flex-1">
                  <ProtocolInspector
                    connectionState={nodeAlpha.connectionState}
                    activePeer={nodeAlpha.activePeer}
                    ownPublicKeyBase64={nodeAlpha.publicKeyBase64}
                    ownPrivateKey={nodeAlpha.keyPair ? nodeAlpha.keyPair.privateKey : null}
                  />
                </div>
                <div className="h-60">
                  <ConsoleLogs logs={nodeAlpha.logs} onClear={() => {}} />
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
