/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  ConnectionLog,
  BluetoothDeviceNode,
  PeerSession,
  ConnectionState,
  BroadcastPacket,
  Message
} from "../types";
import {
  generateECDHKeyPair,
  exportPublicKey,
  importPublicKey,
  deriveSharedAESKey,
  calculateFingerprint,
  encryptMessage,
  decryptMessage
} from "../utils/cryptoUtils";

// Generate a random mock BLE MAC on startup
const generateRandomMac = (): string => {
  const hexHex = "0123456789ABCDEF";
  const macArr = [];
  for (let i = 0; i < 6; i++) {
    const p1 = hexHex[Math.floor(Math.random() * 16)];
    const p2 = hexHex[Math.floor(Math.random() * 16)];
    macArr.push(`${p1}${p2}`);
  }
  return macArr.join(":");
};

export function useBluetoothNode(nodeIdentifier: string, defaultName: string) {
  const [ownName, setOwnName] = useState(() => {
    const saved = localStorage.getItem(`ble_chat_name_${nodeIdentifier}`);
    return saved || defaultName;
  });

  const [ownMac] = useState(() => {
    const saved = localStorage.getItem(`ble_chat_mac_${nodeIdentifier}`);
    if (saved) return saved;
    const fresh = generateRandomMac();
    localStorage.setItem(`ble_chat_mac_${nodeIdentifier}`, fresh);
    return fresh;
  });

  const [connectionState, setConnectionState] = useState<ConnectionState>("DISCONNECTED");
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredDevices, setDiscoveredDevices] = useState<BluetoothDeviceNode[]>([]);
  const [activePeer, setActivePeer] = useState<PeerSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [logs, setLogs] = useState<ConnectionLog[]>([]);

  // Cryptographic Keys
  const [keyPair, setKeyPair] = useState<CryptoKeyPair | null>(null);
  const [publicKeyBase64, setPublicKeyBase64] = useState<string>("");

  // Keep ref of active values for the event listener callbacks
  const stateRef = useRef({
    ownMac,
    ownName,
    connectionState,
    isScanning,
    activePeer,
    keyPair,
    publicKeyBase64
  });

  useEffect(() => {
    stateRef.current = {
      ownMac,
      ownName,
      connectionState,
      isScanning,
      activePeer,
      keyPair,
      publicKeyBase64
    };
  }, [ownMac, ownName, connectionState, isScanning, activePeer, keyPair, publicKeyBase64]);

  // Persist name edits
  useEffect(() => {
    localStorage.setItem(`ble_chat_name_${nodeIdentifier}`, ownName);
  }, [ownName, nodeIdentifier]);

  // Initialize Local ECDH Key Rings on startup
  useEffect(() => {
    const initKeys = async () => {
      try {
        addLog("info", "Generating local NIST P-256 Elliptic Curve key rings...");
        const pair = await generateECDHKeyPair();
        const pubBase64 = await exportPublicKey(pair.publicKey);
        setKeyPair(pair);
        setPublicKeyBase64(pubBase64);
        addLog("success", "Cryptographic keypairs compiled. Ready for E2EE swaps.");
      } catch (err: any) {
        addLog("error", `Key generation failure: ${err.message}`);
      }
    };
    initKeys();
  }, []);

  const addLog = useCallback((type: ConnectionLog["type"], message: string) => {
    const newLog: ConnectionLog = {
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now(),
      type,
      message,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 50)); // Keep last 50 logs
  }, []);

  // Set up BroadcastChannel to act as the offline BLE/RF physical Layer
  const bcRef = useRef<BroadcastChannel | null>(null);

  const broadcastPacket = useCallback((type: BroadcastPacket["type"], payload: any, recipientMac?: string) => {
    if (!bcRef.current) return;
    const packet: BroadcastPacket = {
      type,
      senderMac: ownMac,
      senderName: ownName,
      recipientMac,
      payload,
    };
    try {
      bcRef.current.postMessage(packet);
      addLog("tx", `Dispatched BLE Frame: ${type} ${recipientMac ? `-> [${recipientMac}]` : ""}`);
    } catch (err: any) {
      addLog("error", `RF Broadcast failure: ${err.message}`);
    }
  }, [ownMac, ownName, addLog]);

  // Scanning beacon interval
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isScanning && connectionState === "SCANNING") {
      // Send an ADVERTISE packet every 2.5 seconds
      interval = setInterval(() => {
        // Random RSSI based on simulated spatial distance
        const randRssi = -40 - Math.floor(Math.random() * 45);
        broadcastPacket("ADVERTISE", { rssi: randRssi });
      }, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isScanning, connectionState, broadcastPacket]);

  // Toggle Scanning State
  const toggleScanning = useCallback(() => {
    if (connectionState !== "DISCONNECTED" && connectionState !== "SCANNING") return;

    if (!isScanning) {
      setConnectionState("SCANNING");
      setIsScanning(true);
      setDiscoveredDevices([]);
      addLog("info", "Initiating BLE Radio Interface. Discovering active beacons...");
      // Trigger instant discovery ping
      broadcastPacket("ADVERTISE", { rssi: -55 });
    } else {
      setConnectionState("DISCONNECTED");
      setIsScanning(false);
      setDiscoveredDevices([]);
      addLog("info", "Deactivated BLE Scanning. RF registers cleared.");
    }
  }, [connectionState, isScanning, broadcastPacket, addLog]);

  // Clean stale scanned devices (e.g. timeout devices that haven't advertised for 8 seconds)
  useEffect(() => {
    if (!isScanning) return;
    const cleanup = setInterval(() => {
      const now = Date.now();
      setDiscoveredDevices((prev) =>
        prev.filter((d) => now - d.lastSeen < 8000)
      );
    }, 4000);
    return () => clearInterval(cleanup);
  }, [isScanning]);

  // Initiate connection request over BLE GATT
  const connectToDevice = useCallback(async (targetDevice: BluetoothDeviceNode) => {
    if (connectionState !== "SCANNING" && connectionState !== "DISCONNECTED") return;

    setConnectionState("CONNECTING");
    addLog("info", `Requesting BLE GATT pairing to peer device [${targetDevice.name}] [${targetDevice.mac}]...`);
    broadcastPacket("CONNECT_REQ", { rssi: targetDevice.rssi }, targetDevice.mac);

    // Watchdog timeout to abort if handshake hangs
    setTimeout(() => {
      if (stateRef.current.connectionState === "CONNECTING") {
        setConnectionState("SCANNING");
        addLog("warn", "Pairing connection request timed out. Retrying...");
      }
    }, 6000);
  }, [connectionState, broadcastPacket, addLog]);

  // Disconnect active GATT peer session
  const disconnectPeer = useCallback(() => {
    if (activePeer) {
      addLog("info", `Terminating BLE GATT link with ${activePeer.name}...`);
      broadcastPacket("DISCONNECT", {}, activePeer.mac);
    }
    setConnectionState("DISCONNECTED");
    setIsScanning(false);
    setActivePeer(null);
    setDiscoveredDevices([]);
    addLog("success", "Active BLE connection broken. Local memory sanitised.");
  }, [activePeer, broadcastPacket, addLog]);

  // Key negotiation and secure channels
  const handleKeyExchange = useCallback(async (peerMac: string, peerName: string, peerPublicKeyBase64: string, rssi: number) => {
    const currentKeys = stateRef.current.keyPair;
    if (!currentKeys) {
      addLog("error", "Local cryptography hardware missing. Generate keyrings.");
      return;
    }

    try {
      addLog("info", "Ingested public key swap. Deriving shared AES key via Elliptic Curve Diffie-Hellman...");

      // 1. Import Peer's Public Key SPKI Base64 representation
      const peerCryptoKey = await importPublicKey(peerPublicKeyBase64);

      // 2. Derive Shared AES-256 Symmetric Key
      const sharedAESKey = await deriveSharedAESKey(currentKeys.privateKey, peerCryptoKey);

      // 3. Compute Safety Verification Digit String
      const selfPubBase64 = stateRef.current.publicKeyBase64;
      const fingerVal = await calculateFingerprint(selfPubBase64, peerPublicKeyBase64);

      // Save peer session details securely
      setActivePeer({
        mac: peerMac,
        name: peerName,
        publicKeyBase64: peerPublicKeyBase64,
        sharedKey: sharedAESKey,
        fingerprint: fingerVal,
        rssi,
      });

      setConnectionState("ENCRYPTED_SESSION");
      addLog("success", `Secure AES-256-GCM context generated! Verification fingerprint: ${fingerVal}`);
    } catch (err: any) {
      addLog("error", `Cryptographic derivation failure: ${err.message}`);
      setConnectionState("DISCONNECTED");
    }
  }, [addLog]);

  // Broadcast securely encrypted chat packets
  const sendSecureMessage = useCallback(async (cleartext: string) => {
    const peer = stateRef.current.activePeer;
    if (!peer || !peer.sharedKey || stateRef.current.connectionState !== "ENCRYPTED_SESSION") {
      addLog("error", "Secure send denied: No active encryption session validated.");
      return;
    }

    try {
      // Encrypt message cleartext using Derived AES-GCM Key
      const { ciphertextBase64, ivHex } = await encryptMessage(cleartext, peer.sharedKey);

      // Dispatch Secure Broadcast Payload Container
      broadcastPacket(
        "CHAT_MSG",
        {
          ciphertextBase64,
          ivHex,
          fingerprint: peer.fingerprint,
        },
        peer.mac
      );

      // Add to local logs
      const newMessage: Message = {
        id: Math.random().toString(36).substring(7),
        timestamp: Date.now(),
        senderMac: ownMac,
        senderName: ownName,
        recipientMac: peer.mac,
        cleartext,
        ciphertextHex: ciphertextBase64,
        ivHex,
        fingerprint: peer.fingerprint,
        isIncoming: false,
        decryptionFailed: false,
      };

      setMessages((prev) => [...prev, newMessage]);
      addLog("tx", "Dispatched SECURE payload envelope over BLE GCM channel.");
    } catch (err: any) {
      addLog("error", `Encryption envelope wrapping failure: ${err.message}`);
    }
  }, [ownMac, ownName, broadcastPacket, addLog]);

  // Man-In-The-Middle simulation / Noise injector (modifies hexadecimal cipher details to trigger Auth failure)
  const injectNoiseInPayload = useCallback((targetMessageId: string) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== targetMessageId) return msg;
        // Tamper with cipher characters to simulate bad hardware signals or MITM tamper
        const corruptHex = msg.ciphertextHex.split("");
        if (corruptHex.length > 5) {
          // Flip characters in Base64 cipher index
          corruptHex[0] = corruptHex[0] === "A" ? "B" : "A";
          corruptHex[2] = corruptHex[2] === "X" ? "Y" : "X";
        }
        return {
          ...msg,
          ciphertextHex: corruptHex.join(""),
          decryptionFailed: true,
          tampered: true,
        };
      })
    );
    addLog("warn", "Synthesized custom radio wave noise injection. Authentic decryption is now unviable.");
  }, [addLog]);

  // Force mismatched keys / rotate our key unilaterally (destroys shared state synchronization)
  const triggerKeyMismatches = useCallback(async () => {
    try {
      addLog("warn", "Unilaterally rotating local asymmetric ECDH keyrings...");
      const pair = await generateECDHKeyPair();
      const pubBase64 = await exportPublicKey(pair.publicKey);
      setKeyPair(pair);
      setPublicKeyBase64(pubBase64);

      // If we had active peer, sharedKey is now out of sync!
      if (activePeer) {
        addLog("error", `Cryptographic drift! Key exchange required. Peer ${activePeer.name} using deprecated curve session.`);
        // Remove shared key but keep peer to let them witness authentication check exceptions
        setActivePeer((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            sharedKey: null, // Out of sync key will crash decryption checks
          };
        });
      }
      addLog("success", "Key rotated. Future decryptions will verify check failures.");
    } catch (err: any) {
      addLog("error", `Key rotation fail: ${err.message}`);
    }
  }, [activePeer, addLog]);

  // Connect BroadcastChannel on mount
  useEffect(() => {
    bcRef.current = new BroadcastChannel("offline-ble-chat-network");

    const handleBroadcastMessage = async (event: MessageEvent) => {
      const packet: BroadcastPacket = event.data;
      if (!packet || typeof packet !== "object") return;

      // Anti-Loop check: never read own broadcasts
      if (packet.senderMac === stateRef.current.ownMac) return;

      const { type, senderMac, senderName, recipientMac, payload } = packet;

      // Handle BLE Advertisements (Scanning)
      if (type === "ADVERTISE") {
        if (stateRef.current.isScanning) {
          setDiscoveredDevices((prev) => {
            const exists = prev.find((d) => d.mac === senderMac);
            const freshDevice: BluetoothDeviceNode = {
              mac: senderMac,
              name: senderName,
              rssi: payload.rssi || -70,
              lastSeen: Date.now(),
            };

            if (exists) {
              return prev.map((d) => (d.mac === senderMac ? freshDevice : d));
            } else {
              addLog("rx", `Discovered active BLE beacon: [${senderName}]`);
              return [...prev, freshDevice];
            }
          });

          // Reply with own advertise packet immediately to establish zero-waiting discovery
          if (payload.initialDiscoverPing) return; // Prevent loop
        }
        return;
      }

      // Handle direct message targets, ignore if it is meant for someone else
      if (recipientMac && recipientMac !== stateRef.current.ownMac) return;

      switch (type) {
        case "CONNECT_REQ":
          if (stateRef.current.connectionState === "SCANNING" || stateRef.current.connectionState === "DISCONNECTED") {
            addLog("rx", `Received Bluetooth GATT Pairing request from device [${senderName}]`);
            setConnectionState("CONNECTED");
            // Reply with CONNECT_ACK immediately, including our public key to kick off swap
            broadcastPacket("CONNECT_ACK", {
              publicKeyBase64: stateRef.current.publicKeyBase64,
              rssi: payload.rssi || -60,
            }, senderMac);

            setConnectionState("KEY_EXCHANGE");
          }
          break;

        case "CONNECT_ACK":
          if (stateRef.current.connectionState === "CONNECTING") {
            addLog("rx", `GATT pairing accepted by [${senderName}]. Swapping public curves...`);
            setConnectionState("KEY_EXCHANGE");

            // Send our public key SPKI Base64 representation to prompt swap derivation on peer side
            broadcastPacket("KEY_EXCHANGE", {
              publicKeyBase64: stateRef.current.publicKeyBase64,
              rssi: payload.rssi || -60,
            }, senderMac);

            // Execute local key agreement and key generation
            await handleKeyExchange(senderMac, senderName, payload.publicKeyBase64, payload.rssi || -60);
          }
          break;

        case "KEY_EXCHANGE":
          if (stateRef.current.connectionState === "KEY_EXCHANGE") {
            addLog("rx", `Received ECDH public curve SPKI slice from [${senderName}]. Synthesizing keys...`);
            await handleKeyExchange(senderMac, senderName, payload.publicKeyBase64, payload.rssi || -60);
          }
          break;

        case "CHAT_MSG":
          if (stateRef.current.connectionState === "ENCRYPTED_SESSION" && stateRef.current.activePeer?.mac === senderMac) {
            addLog("rx", `Incoming Ciphertext Packet intercepted from BLE waves...`);
            const peer = stateRef.current.activePeer;

            let decryptedText = "";
            let decryptionFailed = false;

            if (!peer.sharedKey) {
              decryptionFailed = true;
            } else {
              try {
                // Decrypt message ciphertext using AES-GCM 256
                decryptedText = await decryptMessage(payload.ciphertextBase64, payload.ivHex, peer.sharedKey);
              } catch (err: any) {
                decryptionFailed = true;
                addLog("error", `CRITICAL: E2EE Decryption tag verification mismatch! Blocked injection: ${err.message}`);
              }
            }

            const incomingMsg: Message = {
              id: Math.random().toString(36).substring(7),
              timestamp: Date.now(),
              senderMac: senderMac,
              senderName: senderName,
              recipientMac: stateRef.current.ownMac,
              cleartext: decryptedText,
              ciphertextHex: payload.ciphertextBase64,
              ivHex: payload.ivHex,
              fingerprint: payload.fingerprint,
              isIncoming: true,
              decryptionFailed,
            };

            setMessages((prev) => [...prev, incomingMsg]);
          }
          break;

        case "DISCONNECT":
          if (stateRef.current.activePeer?.mac === senderMac) {
            addLog("warn", `Remote device [${senderName}] closed the BLE connection session.`);
            setConnectionState("DISCONNECTED");
            setIsScanning(false);
            setActivePeer(null);
            setDiscoveredDevices([]);
          }
          break;

        default:
          break;
      }
    };

    bcRef.current.addEventListener("message", handleBroadcastMessage);

    return () => {
      if (bcRef.current) {
        bcRef.current.close();
      }
    };
  }, [ownMac, broadcastPacket, handleKeyExchange, addLog]);

  return {
    ownName,
    ownMac,
    connectionState,
    isScanning,
    discoveredDevices,
    activePeer,
    messages,
    logs,
    publicKeyBase64,
    keyPair,
    setOwnName,
    toggleScanning,
    connectToDevice,
    disconnectPeer,
    sendSecureMessage,
    injectNoiseInPayload,
    triggerKeyMismatches,
    addLog,
  };
}
