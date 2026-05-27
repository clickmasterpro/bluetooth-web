/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Bluetooth,
  BluetoothSearching,
  Cpu,
  Smartphone,
  Laptop,
  Radio,
  RefreshCw,
  TrendingDown,
  UserCheck,
  Power,
  Lock,
  Wifi,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check
} from "lucide-react";
import { BluetoothDeviceNode, ConnectionState, PeerSession } from "../types";

interface BluetoothScannerProps {
  connectionState: ConnectionState;
  discoveredDevices: BluetoothDeviceNode[];
  activePeer: PeerSession | null;
  onConnect: (device: BluetoothDeviceNode) => void;
  onDisconnect: () => void;
  onScanToggle: () => void;
  isScanning: boolean;
  ownName: string;
  ownMac: string;
  onOwnNameChange: (name: string) => void;
  realBluetoothStatus: "unsupported" | "locked" | "available";
  onRequestRealBluetooth: () => void;
}

export const BluetoothScanner: React.FC<BluetoothScannerProps> = ({
  connectionState,
  discoveredDevices,
  activePeer,
  onConnect,
  onDisconnect,
  onScanToggle,
  isScanning,
  ownName,
  ownMac,
  onOwnNameChange,
  realBluetoothStatus,
  onRequestRealBluetooth,
}) => {
  const [copiedMac, setCopiedMac] = useState(false);
  const [deviceFilter, setDeviceFilter] = useState<"all" | "high" | "low">("all");

  const copyMac = () => {
    navigator.clipboard.writeText(ownMac);
    setCopiedMac(true);
    setTimeout(() => setCopiedMac(false), 2000);
  };

  const getRssiColor = (rssi: number) => {
    if (rssi >= -60) return "text-emerald-400";
    if (rssi >= -75) return "text-amber-400";
    return "text-rose-400";
  };

  const getRssiLabel = (rssi: number) => {
    if (rssi >= -60) return "Excellent (Highly stable)";
    if (rssi >= -75) return "Stable (Nearby)";
    return "Weak (Prone to drop)";
  };

  const filteredDevices = discoveredDevices.filter((device) => {
    if (deviceFilter === "high") return device.rssi >= -65;
    if (deviceFilter === "low") return device.rssi < -65;
    return true;
  });

  return (
    <div className="flex flex-col gap-5 h-full" id="bluetooth-scanner-panel">
      {/* Own Device Metadata Card */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col gap-3" id="own-device-profile">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="text-cyan-400 w-5 h-5 animate-pulse" />
            <h3 className="text-sm font-medium text-slate-200">Local Device Node</h3>
          </div>
          <span className="text-[10px] font-mono bg-slate-800/80 px-2 py-0.5 rounded text-cyan-400 border border-slate-700/50">
            BLE Mode Enabled
          </span>
        </div>

        <div className="space-y-3 mt-1">
          <div>
            <label className="text-xs text-slate-400 font-medium block mb-1">Local Node Name (BLE Advertised)</label>
            <input
              type="text"
              value={ownName}
              onChange={(e) => onOwnNameChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm text-slate-100 outline-none transition-colors"
              placeholder="e.g. Pixel 8 Pro"
              disabled={connectionState !== "DISCONNECTED" && connectionState !== "SCANNING"}
              id="node-name-input"
            />
          </div>

          <div className="flex items-center justify-between text-xs bg-slate-950 rounded-lg p-2.5 border border-slate-800/80">
            <span className="text-slate-400">Virtual MAC Address:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-cyan-300 font-medium">{ownMac}</span>
              <button
                onClick={copyMac}
                className="text-slate-500 hover:text-slate-300 transition-colors p-1"
                title="Copy Address"
              >
                {copiedMac ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Active Session Status Bar */}
      {activePeer && (
        <div className="bg-cyan-950/20 border border-cyan-800/30 rounded-xl p-4 flex flex-col gap-3" id="active-peer-card">
          <div className="flex justify-between items-start">
            <div className="flex gap-2">
              <div className="bg-cyan-500/10 p-2 rounded-lg text-cyan-400">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-slate-100">{activePeer.name}</h4>
                <p className="font-mono text-[10px] text-slate-400">{activePeer.mac}</p>
              </div>
            </div>
            <button
              onClick={onDisconnect}
              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs px-3 py-1 rounded-lg transition-all"
              id="disconnect-peer-btn"
            >
              Terminate BLE
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-slate-900/50 p-2.5 rounded-lg">
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500 text-[10px]">Signal Loss</span>
              <span className={getRssiColor(activePeer.rssi)}>{activePeer.rssi} dBm</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500 text-[10px]">E2EE Status</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <Lock className="w-3 h-3" /> NIST P-256
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Scanning Header & Controls */}
      <div className="flex flex-col gap-3 flex-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="text-slate-400 w-4 h-4" />
            <h3 className="text-sm font-semibold text-slate-300">Discovered Nearby Beacons</h3>
          </div>
          <button
            onClick={onScanToggle}
            disabled={connectionState !== "DISCONNECTED" && connectionState !== "SCANNING"}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-all ${
              isScanning
                ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30 animate-pulse"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700"
            }`}
            id="ble-scanning-toggle-btn"
          >
            {isScanning ? (
              <>
                <BluetoothSearching className="w-3.5 h-3.5 animate-spin" />
                Scanning BLE
              </>
            ) : (
              <>
                <Power className="w-3.5 h-3.5" />
                Start Scan
              </>
            )}
          </button>
        </div>

        {/* Scan Filter Options */}
        {isScanning && (
          <div className="flex items-center justify-between bg-slate-900/50 p-1.5 rounded-lg border border-slate-800/60">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium px-2">RSSI filter</span>
            <div className="flex gap-1 text-[10px]">
              <button
                onClick={() => setDeviceFilter("all")}
                className={`px-2 py-1 rounded transition-colors ${
                  deviceFilter === "all" ? "bg-slate-800 text-cyan-400" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setDeviceFilter("high")}
                className={`px-2 py-1 rounded transition-colors ${
                  deviceFilter === "high" ? "bg-slate-800 text-emerald-400" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Strong (≥ -65dBm)
              </button>
              <button
                onClick={() => setDeviceFilter("low")}
                className={`px-2 py-1 rounded transition-colors ${
                  deviceFilter === "low" ? "bg-slate-800 text-rose-400" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Distal (&lt; -65dBm)
              </button>
            </div>
          </div>
        )}

        {/* List of Discovered Nodes */}
        <div className="bg-slate-950 border border-slate-900 rounded-xl flex-1 overflow-y-auto max-h-[300px] sm:max-h-none p-3 flex flex-col gap-2 min-h-[140px]">
          {!isScanning ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-500 gap-2">
              <Bluetooth className="w-8 h-8 opacity-40 text-slate-500" />
              <p className="text-xs font-medium">Bluetooth RF interface is idle.</p>
              <p className="text-[10px] text-slate-600 max-w-[200px]">
                Initiate the BLE scanning process above to advertise and discover nearby E2EE peers.
              </p>
            </div>
          ) : filteredDevices.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-500 gap-2">
              <RefreshCw className="w-6 h-6 text-cyan-400/80 animate-spin" />
              <p className="text-xs font-medium">Broadcasting BLE advertisements...</p>
              <p className="text-[10px] text-slate-600 max-w-[200px]">
                Waiting for neighbor packets. Open this app in another tab/device to link as separate peers peer-to-peer!
              </p>
            </div>
          ) : (
            filteredDevices.map((device) => {
              const isSessionPeer = activePeer?.mac === device.mac;
              return (
                <div
                  key={device.mac}
                  className={`border p-3 rounded-lg flex items-center justify-between transition-all ${
                    isSessionPeer
                      ? "bg-cyan-950/20 border-cyan-500/40"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                  }`}
                  id={`device-node-${device.mac.replace(/:/g, "")}`}
                >
                  <div className="flex gap-2.5 items-center">
                    <div
                      className={`p-2 rounded-lg ${
                        isSessionPeer ? "bg-cyan-500/20 text-cyan-400" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-200">{device.name}</span>
                        {isSessionPeer && (
                          <span className="bg-emerald-500/10 text-emerald-400 text-[9px] px-1.5 py-0.2 rounded border border-emerald-500/20">
                            Linked
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 mt-0.5">
                        <span>{device.mac}</span>
                        <span>•</span>
                        <span className={getRssiColor(device.rssi)} title={getRssiLabel(device.rssi)}>
                          {device.rssi} dBm
                        </span>
                      </div>
                    </div>
                  </div>

                  {!activePeer ? (
                    <button
                      onClick={() => onConnect(device)}
                      className="bg-cyan-500/10 hover:bg-cyan-500 text-slate-300 hover:text-slate-950 text-xs px-2.5 py-1.5 rounded-lg border border-cyan-500/30 transition-all font-medium cursor-pointer"
                    >
                      Connect BLE
                    </button>
                  ) : isSessionPeer ? (
                    <span className="text-cyan-400">
                      <UserCheck className="w-4 h-4" />
                    </span>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Real Hardware Web Bluetooth Section */}
      <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-3.5 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-slate-400" />
          <h4 className="text-xs font-semibold text-slate-300">Physical Web Bluetooth Bridge</h4>
        </div>
        <p className="text-[10px] text-slate-400 leading-relaxed">
          The Chrome Web Bluetooth API allows direct pairing with real custom BLE hardware (e.g. Arduino BLE, Raspberry Pi, Android BLE GATT servers).
        </p>

        <div className="flex items-center justify-between mt-1 bg-slate-950 border border-slate-800 px-2.5 py-2 rounded-lg text-[9px]">
          <span className="text-slate-500">Iframe Permissions:</span>
          {realBluetoothStatus === "unsupported" ? (
            <span className="text-rose-400 font-mono flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Hardware Blocked
            </span>
          ) : (
            <span className="text-emerald-400 font-mono flex items-center gap-1">
              <Power className="w-3 h-3 text-emerald-400" /> API Available
            </span>
          )}
        </div>

        <button
          onClick={onRequestRealBluetooth}
          className="w-full bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 text-xs py-2 rounded-lg transition-all font-mono inline-flex items-center justify-center gap-2"
          id="real-bluetooth-bonding-btn"
        >
          <Bluetooth className="w-3.5 h-3.5 text-cyan-400" />
          navigator.bluetooth.requestDevice()
        </button>
      </div>
    </div>
  );
};
