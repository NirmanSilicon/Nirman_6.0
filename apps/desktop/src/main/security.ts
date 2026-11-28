import type { IpcMainInvokeEvent } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { SupportedFileType, SupportedMimeType } from "../shared/types.ts";

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB per file
export const MAX_PACKET_SIZE_BYTES = 200 * 1024 * 1024; // 200MB per packet
export const MAX_ZIP_ENTRIES = 50;
export const MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES = 100 * 1024 * 1024; // 100MB per archive
export const MAX_ZIP_COMPRESSION_RATIO = 100;
export const ALLOWED_INTAKE_EXTENSIONS = new Set([".pdf", ".png", ".jpg", ".jpeg"]);

export function getContentSecurityPolicy(isDevelopment: boolean): string {
  return [
    "default-src 'self'",
    isDevelopment ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    isDevelopment
      ? "connect-src 'self' ws://localhost:* http://localhost:*"
      : "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join("; ");
}

export function validateIpcSender(
  event: IpcMainInvokeEvent,
  isDevelopment: boolean,
  devServerUrl?: string,
  mainWindowName?: string
): void {
  if (!event.senderFrame) {
    throw new Error("Security violation: IPC senderFrame is undefined.");
  }

  const senderUrl = event.senderFrame.url;
  if (!senderUrl) {
    throw new Error("Security violation: IPC sender URL is empty.");
  }

  if (isDevelopment && devServerUrl) {
    let allowedOrigin: string;
    let senderOrigin: string;
    try {
      allowedOrigin = new URL(devServerUrl).origin;
      senderOrigin = new URL(senderUrl).origin;
    } catch {
      throw new Error("Security violation: Invalid IPC sender URL in development.");
    }

    if (senderOrigin !== allowedOrigin) {
      throw new Error(
        `Security violation: Unauthorized IPC origin '${senderOrigin}', expected '${allowedOrigin}'`
      );
    }
    return;
  }

  // Packaged build: sender must match the exact file:// URL of the bundled renderer
  if (mainWindowName) {
    const expectedEntry = pathToFileURL(
      path.join(__dirname, `../renderer/${mainWindowName}/index.html`)
    ).href;
    if (senderUrl !== expectedEntry) {
      throw new Error(
        `Security violation: Unauthorized packaged IPC entry point '${senderUrl}'`
      );
    }
  }
}

export function validateBufferSignature(
  buffer: Buffer
): { valid: boolean; mimeType?: SupportedMimeType; fileType?: SupportedFileType } {
  if (!buffer || buffer.length < 4) {
    return { valid: false };
  }

  // PDF magic bytes: %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { valid: true, mimeType: "application/pdf", fileType: "pdf" };
  }

  // PNG magic bytes: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, mimeType: "image/png", fileType: "png" };
  }

  // JPEG magic bytes: 0xFF 0xD8 0xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, mimeType: "image/jpeg", fileType: "jpeg" };
  }

  return { valid: false };
}

export async function validateFileSignature(
  filePath: string
): Promise<{ valid: boolean; mimeType?: SupportedMimeType; fileType?: SupportedFileType }> {
  const handle = await fs.open(filePath, "r");
  try {
    const buffer = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buffer, 0, 16, 0);
    return validateBufferSignature(buffer.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

export async function validatePdfMagicAndHeader(
  filePathOrBuffer: string | Buffer
): Promise<{ valid: boolean; version?: string; reason?: string }> {
  let headerBuf: Buffer;
  if (Buffer.isBuffer(filePathOrBuffer)) {
    headerBuf = filePathOrBuffer.subarray(0, 64);
  } else {
    const handle = await fs.open(filePathOrBuffer, "r");
    try {
      const buf = Buffer.alloc(64);
      const { bytesRead } = await handle.read(buf, 0, 64, 0);
      headerBuf = buf.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }
  }

  if (headerBuf.length < 8) {
    return { valid: false, reason: "File is too short to contain a valid PDF header." };
  }

  // Must start with %PDF-
  if (
    headerBuf[0] !== 0x25 ||
    headerBuf[1] !== 0x50 ||
    headerBuf[2] !== 0x44 ||
    headerBuf[3] !== 0x46 ||
    headerBuf[4] !== 0x2d
  ) {
    return { valid: false, reason: "Missing %PDF- magic bytes at file start." };
  }

  const headText = headerBuf.toString("ascii");
  const versionMatch = /^%PDF-([12]\.[0-9])/.exec(headText);
  if (!versionMatch) {
    return { valid: false, reason: "Malformed PDF version header (expected %PDF-1.x or %PDF-2.x)." };
  }

  return { valid: true, version: versionMatch[1] };
}

export function validateZipEntryPath(entryName: string): {
  valid: boolean;
  isDirectory?: boolean;
  sanitizedName?: string;
  reason?: string;
} {
  if (!entryName || typeof entryName !== "string") {
    return { valid: false, reason: "Empty ZIP entry name." };
  }

  if (entryName.includes("\0")) {
    return { valid: false, reason: "ZIP entry contains null byte." };
  }

  if (entryName.startsWith("/") || entryName.startsWith("\\")) {
    return { valid: false, reason: `Absolute path not allowed in ZIP entry '${entryName}'.` };
  }

  if (/^[a-zA-Z]:/.test(entryName)) {
    return { valid: false, reason: `Drive letter not allowed in ZIP entry '${entryName}'.` };
  }

  const normalized = entryName.replace(/\\/g, "/");
  const segments = normalized.split("/");
  for (const seg of segments) {
    if (seg === "..") {
      return { valid: false, reason: `Path traversal ('..') not allowed in ZIP entry '${entryName}'.` };
    }
  }

  const isDirectory = normalized.endsWith("/");
  if (isDirectory) {
    return { valid: true, isDirectory: true };
  }

  const baseName = segments[segments.length - 1];
  if (!baseName || baseName === ".") {
    return { valid: false, reason: `Invalid filename in ZIP entry '${entryName}'.` };
  }

  const sanitizedName = baseName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return { valid: true, isDirectory: false, sanitizedName };
}

export async function validateFileSize(
  filePath: string,
  maxBytes: number = MAX_FILE_SIZE_BYTES
): Promise<{ valid: boolean; size: number }> {
  const stat = await fs.stat(filePath);
  return {
    valid: stat.size > 0 && stat.size <= maxBytes,
    size: stat.size
  };
}
