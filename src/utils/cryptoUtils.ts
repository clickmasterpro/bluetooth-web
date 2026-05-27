/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Utility functions for binary/hex/base64 conversions
export function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function hexToUint8Array(hexString: string): Uint8Array {
  const cleanHex = hexString.replace(/\s+/g, "");
  if (cleanHex.length % 2 !== 0) {
    throw new Error("Invalid hex string length");
  }
  const length = cleanHex.length / 2;
  const arr = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    arr[i] = parseInt(cleanHex.substring(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Generates an ECDH key pair on the NIST P-256 elliptic curve
 */
export async function generateECDHKeyPair(): Promise<CryptoKeyPair> {
  return await window.crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true, // Extractable so we can share the public key
    ["deriveKey", "deriveBits"]
  );
}

/**
 * Exports a public CryptoKey to SPKI format, encoded as Base64 string
 */
export async function exportPublicKey(publicKey: CryptoKey): Promise<string> {
  const exported = await window.crypto.subtle.exportKey("spki", publicKey);
  return arrayBufferToBase64(exported);
}

/**
 * Imports a peer's public key from a Base64-encoded SPKI string
 */
export async function importPublicKey(publicKeyBase64: string): Promise<CryptoKey> {
  const buffer = base64ToArrayBuffer(publicKeyBase64);
  return await window.crypto.subtle.importKey(
    "spki",
    buffer,
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true,
    []
  );
}

/**
 * Derives a shared symmetric AES-GCM (256-bit) key from owner private key and peer public key
 */
export async function deriveSharedAESKey(
  privateKey: CryptoKey,
  peerPublicKey: CryptoKey
): Promise<CryptoKey> {
  return await window.crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: peerPublicKey,
    },
    privateKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    true,
    ["encrypt", "decrypt"]
  );
}

/**
 * Generates a WhatsApp/Signal style cryptographic safety fingerprint (blocks of digits)
 * using SHA-256 of both public keys sorted alphabetically
 */
export async function calculateFingerprint(
  pubKeyA: string,
  pubKeyB: string
): Promise<string> {
  // Sort keys alphabetically to ensure deterministic results on both sides
  const sortedKeys = [pubKeyA, pubKeyB].sort().join("|");
  const encoder = new TextEncoder();
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoder.encode(sortedKeys));
  const hashHex = bufferToHex(hashBuffer);

  // Take portion of the hash and split into 5 groups of 5 digits
  // Convert hex segments into integers mod 100000 to get clean 5-digit blocks
  const blocks: string[] = [];
  for (let i = 0; i < 5; i++) {
    const hexSlice = hashHex.substring(i * 6, i * 6 + 6);
    const intVal = parseInt(hexSlice, 16);
    const blockVal = (intVal % 100000).toString().padStart(5, "0");
    blocks.push(blockVal);
  }

  return blocks.join(" ");
}

/**
 * Encrypts a string message using AES-GCM 256-bit
 */
export async function encryptMessage(
  cleartext: string,
  aesKey: CryptoKey
): Promise<{ ciphertextBase64: string; ivHex: string }> {
  // AES-GCM requires a secure random 12-byte initialization vector (IV) for each message
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const cleartextData = encoder.encode(cleartext);

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    aesKey,
    cleartextData
  );

  return {
    ciphertextBase64: arrayBufferToBase64(encryptedBuffer),
    ivHex: bufferToHex(iv.buffer),
  };
}

/**
 * Decrypts a secure message using AES-GCM 256-bit
 */
export async function decryptMessage(
  ciphertextBase64: string,
  ivHex: string,
  aesKey: CryptoKey
): Promise<string> {
  const iv = hexToUint8Array(ivHex);
  const ciphertext = base64ToArrayBuffer(ciphertextBase64);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    aesKey,
    ciphertext
  );

  const decoder = new TextDecoder();
  return decoder.decode(decryptedBuffer);
}
