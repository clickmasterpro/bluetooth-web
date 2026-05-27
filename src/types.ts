/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ConnectionState =
  | "DISCONNECTED"
  | "SCANNING"
  | "CONNECTING"
  | "CONNECTED"
  | "KEY_EXCHANGE"
  | "ENCRYPTED_SESSION";

export interface BluetoothDeviceNode {
  mac: string; // MAC-like address, e.g. "4C:65:A8:12:34:B2"
  name: string;
  rssi: number; // Received Signal Strength Indicator (e.g. -67 dBm)
  lastSeen: number;
}

export interface PeerSession {
  mac: string;
  name: string;
  publicKeyBase64: string; // Client's received ECDH public key standard SPKI format
  sharedKey: CryptoKey | null;
  fingerprint: string; // Safety number string (e.g. "23081 48209 11928 ...")
  rssi: number;
}

export interface EncryptedPacket {
  ivHex: string;
  ciphertextBase64: string;
  senderMac: string;
  recipientMac: string;
  timestamp: number;
  ephemeralPublicKeyBase64?: string; // Opt for dynamic keying
}

export interface Message {
  id: string;
  timestamp: number;
  senderMac: string;
  senderName: string;
  recipientMac: string;
  cleartext: string;
  ciphertextHex: string;
  ivHex: string;
  fingerprint: string; // Fingerprint of encryption session at that time
  isIncoming: boolean;
  decryptionFailed: boolean;
  tampered?: boolean; // MITM simulation flag
}

export interface ConnectionLog {
  id: string;
  timestamp: number;
  type: "info" | "success" | "warn" | "error" | "rx" | "tx";
  message: string;
}

export interface BroadcastPacket {
  type: "ADVERTISE" | "CONNECT_REQ" | "CONNECT_ACK" | "DISCONNECT" | "KEY_EXCHANGE" | "CHAT_MSG";
  senderMac: string;
  senderName: string;
  recipientMac?: string; // Designated target if Peer-to-Peer
  payload: any; // Context-dependent payload
}
