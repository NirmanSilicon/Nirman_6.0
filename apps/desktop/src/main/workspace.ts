import crypto from "node:crypto";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import type {
  DocumentDescriptor,
  PacketDescriptor,
  SupportedFileType,
  SupportedMimeType
} from "../shared/types.ts";
import {
  ALLOWED_INTAKE_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_PACKET_SIZE_BYTES,
  MAX_ZIP_COMPRESSION_RATIO,
  MAX_ZIP_ENTRIES,
  MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES,
  validateBufferSignature,
  validateFileSize,
  validateFileSignature,
  validatePdfMagicAndHeader,
  validateZipEntryPath
} from "./security.ts";

function getElectronApp(): { getPath(name: string): string } | null {
  if (typeof process !== "undefined" && process.versions && process.versions.electron) {
    try {
      if (typeof require !== "undefined") {
        const electron = require("electron");
        return (electron as any).app || (electron as any).default?.app || null;
      }
      if (typeof import.meta !== "undefined" && import.meta && import.meta.url) {
        const nodeRequire = createRequire(import.meta.url);
        const electron = nodeRequire("electron");
        return (electron as any).app || (electron as any).default?.app || null;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export interface StoredDocument {
  id: string;
  name: string;
  size: number;
  mimeType: SupportedMimeType;
  fileType: SupportedFileType;
  originalPath: string;
}

export interface StoredPacket {
  packetId: string;
  schemeId: string;
  asOf: string;
  workspaceDir: string;
  documentCount: number;
  createdAt: string;
  checkMode?: "single_document" | "grouped_documents" | "welfare_scheme";
  documentType?: string;
  groupId?: string;
}

export interface ZipExtractOptions {
  maxEntries?: number;
  maxTotalUncompressedBytes?: number;
  maxFileSizeBytes?: number;
  maxCompressionRatio?: number;
}

export interface ZipSkippedEntry {
  name: string;
  reason: string;
}

export interface ZipExtractResult {
  extractedPaths: string[];
  skipped: ZipSkippedEntry[];
  totalUncompressedBytes: number;
}

function findZipEndOfCentralDirectory(buf: Buffer): number {
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen === buf.length) {
        return i;
      }
    }
  }
  return -1;
}

function disambiguateFilename(sanitizedName: string, usedNames: Set<string>): string {
  const lower = sanitizedName.toLowerCase();
  if (!usedNames.has(lower)) {
    usedNames.add(lower);
    return sanitizedName;
  }

  const ext = path.extname(sanitizedName);
  const stem = path.basename(sanitizedName, ext);
  let counter = 1;
  while (true) {
    const candidate = `${stem}_${counter}${ext}`;
    const candidateLower = candidate.toLowerCase();
    if (!usedNames.has(candidateLower)) {
      usedNames.add(candidateLower);
      return candidate;
    }
    counter++;
  }
}

export async function extractZipSafely(
  zipPath: string,
  destDir: string,
  options: ZipExtractOptions = {}
): Promise<ZipExtractResult> {
  const maxEntries = options.maxEntries ?? MAX_ZIP_ENTRIES;
  const maxTotalUncompressedBytes =
    options.maxTotalUncompressedBytes ?? MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES;
  const maxFileSizeBytes = options.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES;
  const maxCompressionRatio = options.maxCompressionRatio ?? MAX_ZIP_COMPRESSION_RATIO;

  const resolvedZipPath = path.resolve(zipPath);
  const resolvedDestDir = path.resolve(destDir);

  let createdDestDir = false;
  try {
    await fs.access(resolvedDestDir);
  } catch {
    await fs.mkdir(resolvedDestDir, { recursive: true });
    createdDestDir = true;
  }

  const writtenFiles: string[] = [];
  const skipped: ZipSkippedEntry[] = [];
  const usedNames = new Set<string>();

  try {
    const stat = await fs.stat(resolvedZipPath);
    if (stat.size === 0 || stat.size > maxTotalUncompressedBytes) {
      throw new Error(
        `ZIP archive '${path.basename(resolvedZipPath)}' is empty or exceeds size limit.`
      );
    }

    const zipBuf = await fs.readFile(resolvedZipPath);
    const eocdOffset = findZipEndOfCentralDirectory(zipBuf);
    if (eocdOffset < 0) {
      throw new Error("Invalid ZIP archive: End of Central Directory record not found.");
    }

    const totalEntries = zipBuf.readUInt16LE(eocdOffset + 10);
    const cdSize = zipBuf.readUInt32LE(eocdOffset + 12);
    const cdOffset = zipBuf.readUInt32LE(eocdOffset + 16);

    if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      throw new Error("ZIP64 archives are not supported for intake.");
    }

    if (totalEntries > maxEntries) {
      throw new Error(
        `ZIP archive contains ${totalEntries} entries, exceeding the limit of ${maxEntries}.`
      );
    }

    if (cdOffset + cdSize > eocdOffset) {
      throw new Error("Corrupted ZIP archive: Central Directory extends past EOCD.");
    }

    let cursor = cdOffset;
    let totalDeclaredUncompressed = 0;
    let totalActualUncompressed = 0;

    for (let idx = 0; idx < totalEntries; idx++) {
      if (cursor + 46 > eocdOffset || zipBuf.readUInt32LE(cursor) !== 0x02014b50) {
        throw new Error("Corrupted ZIP archive: Invalid Central Directory header.");
      }

      const flags = zipBuf.readUInt16LE(cursor + 8);
      const compressionMethod = zipBuf.readUInt16LE(cursor + 10);
      const compressedSize = zipBuf.readUInt32LE(cursor + 20);
      const uncompressedSize = zipBuf.readUInt32LE(cursor + 24);
      const fileNameLen = zipBuf.readUInt16LE(cursor + 28);
      const extraLen = zipBuf.readUInt16LE(cursor + 30);
      const commentLen = zipBuf.readUInt16LE(cursor + 32);
      const externalAttrs = zipBuf.readUInt32LE(cursor + 38);
      const localHeaderOffset = zipBuf.readUInt32LE(cursor + 42);

      const entryName = zipBuf
        .subarray(cursor + 46, cursor + 46 + fileNameLen)
        .toString("utf8");
      cursor += 46 + fileNameLen + extraLen + commentLen;

      // Reject encrypted entries
      if ((flags & 0x01) !== 0) {
        throw new Error(`Encrypted ZIP entry '${entryName}' is not supported.`);
      }

      // Reject Unix symlinks
      const unixMode = (externalAttrs >>> 16) & 0o170000;
      if (unixMode === 0o120000) {
        throw new Error(`Symbolic link '${entryName}' is not allowed in ZIP archives.`);
      }

      const pathCheck = validateZipEntryPath(entryName);
      if (!pathCheck.valid) {
        throw new Error(pathCheck.reason || `Unsafe ZIP entry path '${entryName}'.`);
      }

      if (pathCheck.isDirectory || !pathCheck.sanitizedName) {
        continue;
      }

      const normalizedSlash = entryName.replace(/\\/g, "/");
      if (
        normalizedSlash.startsWith("__MACOSX/") ||
        pathCheck.sanitizedName.startsWith("._")
      ) {
        skipped.push({ name: entryName, reason: "System metadata entry skipped" });
        continue;
      }

      const ext = path.extname(pathCheck.sanitizedName).toLowerCase();
      if (!ALLOWED_INTAKE_EXTENSIONS.has(ext)) {
        skipped.push({
          name: entryName,
          reason: `Unsupported file type '${ext || "(none)"}'`
        });
        continue;
      }

      if (uncompressedSize > maxFileSizeBytes) {
        throw new Error(
          `ZIP entry '${entryName}' (${uncompressedSize} bytes) exceeds max file size (${maxFileSizeBytes} bytes).`
        );
      }

      totalDeclaredUncompressed += uncompressedSize;
      if (totalDeclaredUncompressed > maxTotalUncompressedBytes) {
        throw new Error(
          `ZIP archive exceeds maximum total uncompressed size (${maxTotalUncompressedBytes} bytes).`
        );
      }

      if (compressionMethod === 8) {
        if (compressedSize === 0 && uncompressedSize > 0) {
          throw new Error(`Suspicious compression ratio in ZIP entry '${entryName}'.`);
        }
        if (compressedSize > 0 && uncompressedSize / compressedSize > maxCompressionRatio) {
          throw new Error(
            `ZIP entry '${entryName}' exceeds maximum compression ratio (${maxCompressionRatio}x).`
          );
        }
      }

      if (
        localHeaderOffset + 30 > zipBuf.length ||
        zipBuf.readUInt32LE(localHeaderOffset) !== 0x04034b50
      ) {
        throw new Error(`Corrupted ZIP archive: Invalid Local File Header for '${entryName}'.`);
      }

      const lfNameLen = zipBuf.readUInt16LE(localHeaderOffset + 26);
      const lfExtraLen = zipBuf.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + lfNameLen + lfExtraLen;
      const dataEnd = dataStart + compressedSize;

      if (dataEnd > zipBuf.length) {
        throw new Error(`Corrupted ZIP archive: Compressed data truncated for '${entryName}'.`);
      }

      const compressedSlice = zipBuf.subarray(dataStart, dataEnd);
      let decompressed: Buffer;

      if (compressionMethod === 0) {
        decompressed = compressedSlice;
      } else if (compressionMethod === 8) {
        try {
          decompressed = zlib.inflateRawSync(compressedSlice, {
            maxOutputLength: maxFileSizeBytes
          });
        } catch (err: any) {
          if (err?.code === "ERR_BUFFER_TOO_LARGE") {
            throw new Error(
              `ZIP bomb detected: '${entryName}' inflated beyond ${maxFileSizeBytes} bytes.`
            );
          }
          throw new Error(`Failed to decompress ZIP entry '${entryName}': ${err?.message || err}`);
        }
      } else {
        throw new Error(
          `Unsupported ZIP compression method (${compressionMethod}) for '${entryName}'.`
        );
      }

      if (decompressed.length === 0) {
        skipped.push({ name: entryName, reason: "Empty file" });
        continue;
      }

      if (decompressed.length > maxFileSizeBytes) {
        throw new Error(
          `ZIP entry '${entryName}' actual size (${decompressed.length} bytes) exceeds limit.`
        );
      }

      totalActualUncompressed += decompressed.length;
      if (totalActualUncompressed > maxTotalUncompressedBytes) {
        throw new Error(
          `ZIP archive actual uncompressed size exceeds ${maxTotalUncompressedBytes} bytes.`
        );
      }

      if (
        compressionMethod === 8 &&
        compressedSize > 0 &&
        decompressed.length / compressedSize > maxCompressionRatio
      ) {
        throw new Error(
          `ZIP entry '${entryName}' actual compression ratio exceeds ${maxCompressionRatio}x.`
        );
      }

      const sig = validateBufferSignature(decompressed);
      if (!sig.valid) {
        skipped.push({ name: entryName, reason: "Invalid or unsupported file magic bytes" });
        continue;
      }

      if (sig.fileType === "pdf") {
        const pdfCheck = await validatePdfMagicAndHeader(decompressed);
        if (!pdfCheck.valid) {
          skipped.push({
            name: entryName,
            reason: pdfCheck.reason || "Malformed PDF header"
          });
          continue;
        }
      }

      const finalName = disambiguateFilename(pathCheck.sanitizedName, usedNames);
      const targetPath = path.resolve(resolvedDestDir, finalName);
      if (!targetPath.startsWith(resolvedDestDir + path.sep)) {
        throw new Error(`Directory traversal detected for output path '${finalName}'.`);
      }

      await fs.writeFile(targetPath, decompressed);
      writtenFiles.push(targetPath);
    }

    return {
      extractedPaths: writtenFiles,
      skipped,
      totalUncompressedBytes: totalActualUncompressed
    };
  } catch (err) {
    // Guaranteed cleanup of partial extraction on failure
    for (const filePath of writtenFiles) {
      await fs.rm(filePath, { force: true }).catch(() => {});
    }
    if (createdDestDir) {
      await fs.rm(resolvedDestDir, { recursive: true, force: true }).catch(() => {});
    }
    throw err;
  }
}

export class WorkspaceManager {
  private workspaceRoot: string;
  private documents: Map<string, StoredDocument> = new Map();
  private packets: Map<string, StoredPacket> = new Map();
  private tempExtractDirs: Set<string> = new Set();

  constructor(customRoot?: string) {
    const app = getElectronApp();
    this.workspaceRoot =
      customRoot ||
      (app
        ? path.join(app.getPath("temp"), "docuready-workspaces")
        : path.join(process.env.TEMP || os.tmpdir(), "docuready-workspaces"));
  }

  public getWorkspaceRoot(): string {
    return this.workspaceRoot;
  }

  public async initialize(): Promise<void> {
    await fs.mkdir(this.workspaceRoot, { recursive: true });
    // Recover/clean any stale directories from previous sessions
    await this.recoverStaleWorkspaces();
  }

  private async recoverStaleWorkspaces(): Promise<void> {
    try {
      const entries = await fs.readdir(this.workspaceRoot, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          const dirPath = path.join(this.workspaceRoot, entry.name);
          await fs.rm(dirPath, { recursive: true, force: true }).catch(() => {});
        }
      }
    } catch {
      // Ignore initial cleanup errors
    }
  }

  public async registerDocument(
    filePath: string
  ): Promise<DocumentDescriptor | null> {
    const resolvedPath = path.resolve(filePath);

    // Validate size
    const sizeCheck = await validateFileSize(resolvedPath);
    if (!sizeCheck.valid) {
      throw new Error(`File '${path.basename(resolvedPath)}' exceeds size limit or is empty.`);
    }

    // Validate file magic bytes
    const sigCheck = await validateFileSignature(resolvedPath);
    if (!sigCheck.valid || !sigCheck.mimeType || !sigCheck.fileType) {
      throw new Error(
        `File '${path.basename(resolvedPath)}' has an invalid signature or unsupported format.`
      );
    }

    if (sigCheck.fileType === "pdf") {
      const pdfCheck = await validatePdfMagicAndHeader(resolvedPath);
      if (!pdfCheck.valid) {
        throw new Error(
          `File '${path.basename(resolvedPath)}' has a malformed PDF header: ${pdfCheck.reason}`
        );
      }
    }

    const id = `doc-${crypto.randomUUID()}`;
    const sanitizedName = path.basename(resolvedPath).replace(/[^a-zA-Z0-9._-]/g, "_");

    const stored: StoredDocument = {
      id,
      name: sanitizedName,
      size: sizeCheck.size,
      mimeType: sigCheck.mimeType,
      fileType: sigCheck.fileType,
      originalPath: resolvedPath
    };

    this.documents.set(id, stored);

    return {
      id,
      name: sanitizedName,
      size: sizeCheck.size,
      mimeType: sigCheck.mimeType,
      fileType: sigCheck.fileType
    };
  }

  public getStoredDocument(id: string): StoredDocument | undefined {
    return this.documents.get(id);
  }

  public async getDocumentContent(documentIdOrName: string): Promise<Buffer | null> {
    if (!documentIdOrName || typeof documentIdOrName !== "string") {
      return null;
    }
    const cleanId = documentIdOrName.trim();
    if (cleanId.includes("..") || cleanId.includes("/") || cleanId.includes("\\")) {
      return null;
    }

    let targetDoc = this.documents.get(cleanId);
    if (!targetDoc) {
      for (const doc of this.documents.values()) {
        if (doc.name === cleanId || doc.id === cleanId) {
          targetDoc = doc;
          break;
        }
      }
    }

    if (!targetDoc) {
      return null;
    }

    try {
      return await fs.readFile(targetDoc.originalPath);
    } catch {
      return null;
    }
  }

  public async createPacket(
    documentIds: string[],
    schemeId: string = "general_scholarship",
    asOf?: string,
    checkMode: "single_document" | "grouped_documents" | "welfare_scheme" = "welfare_scheme",
    documentType?: string,
    groupId?: string
  ): Promise<PacketDescriptor> {
    if (!documentIds || documentIds.length === 0) {
      throw new Error("Cannot create packet: At least one document is required.");
    }

    const packetId = `pkt-${crypto.randomUUID().slice(0, 8)}`;
    const packetDir = path.join(this.workspaceRoot, packetId);

    await fs.mkdir(packetDir, { recursive: true });

    let totalSize = 0;
    const seenNames = new Set<string>();
    for (const docId of documentIds) {
      const doc = this.documents.get(docId);
      if (!doc) {
        throw new Error(`Document ID '${docId}' was not found in the current session.`);
      }

      totalSize += doc.size;
      if (totalSize > MAX_PACKET_SIZE_BYTES) {
        await fs.rm(packetDir, { recursive: true, force: true }).catch(() => {});
        throw new Error("Total packet size exceeds the 200MB limit.");
      }

      let filename = doc.name;
      if (seenNames.has(filename)) {
        const ext = path.extname(doc.name);
        const base = path.basename(doc.name, ext);
        filename = `${base}_${doc.id}${ext}`;
      }
      seenNames.add(filename);

      const destPath = path.join(packetDir, filename);
      // Validate directory traversal
      if (!destPath.startsWith(packetDir)) {
        throw new Error("Directory traversal detected in document filename.");
      }

      await fs.copyFile(doc.originalPath, destPath);
    }

    const effectiveAsOf = asOf || new Date().toISOString().split("T")[0];
    const createdAt = new Date().toISOString();

    const storedPacket: StoredPacket = {
      packetId,
      schemeId,
      asOf: effectiveAsOf,
      workspaceDir: packetDir,
      documentCount: documentIds.length,
      createdAt,
      checkMode,
      ...(documentType ? { documentType } : {}),
      ...(groupId ? { groupId } : {})
    };

    this.packets.set(packetId, storedPacket);

    return {
      packetId,
      schemeId,
      asOf: effectiveAsOf,
      documentCount: documentIds.length,
      createdAt,
      checkMode,
      ...(documentType ? { documentType } : {}),
      ...(groupId ? { groupId } : {})
    };
  }

  public async stageReplacementDocument(
    packetId: string,
    documentId: string
  ): Promise<{ workspaceDir: string; stagedFileName: string; asOf: string; schemeId: string }> {
    const packet = this.packets.get(packetId);
    if (!packet) {
      throw new Error(`Packet '${packetId}' does not exist or has expired.`);
    }
    const doc = this.documents.get(documentId);
    if (!doc) {
      throw new Error(`Document ID '${documentId}' was not found in the current session.`);
    }
    const ext = path.extname(doc.name);
    const base = path.basename(doc.name, ext);
    const stagedFileName = `${base}_rep_${doc.id.slice(0, 6)}${ext}`;
    const destPath = path.join(packet.workspaceDir, stagedFileName);
    if (!destPath.startsWith(packet.workspaceDir)) {
      throw new Error("Directory traversal detected in replacement filename.");
    }
    await fs.copyFile(doc.originalPath, destPath);
    return {
      workspaceDir: packet.workspaceDir,
      stagedFileName,
      asOf: packet.asOf,
      schemeId: packet.schemeId
    };
  }

  public getStoredPacket(packetId: string): StoredPacket | undefined {
    return this.packets.get(packetId);
  }

  public getActiveWorkspaceCount(): number {
    return this.packets.size;
  }

  public async cleanPacket(packetId: string): Promise<boolean> {
    const packet = this.packets.get(packetId);
    if (!packet) return false;

    try {
      await fs.rm(packet.workspaceDir, { recursive: true, force: true });
    } catch {
      // Ignore removal error
    }
    this.packets.delete(packetId);
    return true;
  }

  public async extractAndRegisterZip(
    zipPath: string,
    options: ZipExtractOptions = {}
  ): Promise<{ documents: DocumentDescriptor[]; skipped: ZipSkippedEntry[] }> {
    const extractDir = path.join(this.workspaceRoot, `zip-${crypto.randomUUID().slice(0, 8)}`);
    this.tempExtractDirs.add(extractDir);
    try {
      const result = await extractZipSafely(zipPath, extractDir, options);
      const documents: DocumentDescriptor[] = [];
      for (const extractedPath of result.extractedPaths) {
        const doc = await this.registerDocument(extractedPath);
        if (doc) {
          documents.push(doc);
        }
      }
      return { documents, skipped: result.skipped };
    } catch (err) {
      this.tempExtractDirs.delete(extractDir);
      await fs.rm(extractDir, { recursive: true, force: true }).catch(() => {});
      throw err;
    }
  }

  public async clearAll(): Promise<number> {
    let count = 0;
    for (const packetId of Array.from(this.packets.keys())) {
      await this.cleanPacket(packetId);
      count++;
    }
    for (const extractDir of Array.from(this.tempExtractDirs)) {
      await fs.rm(extractDir, { recursive: true, force: true }).catch(() => {});
      this.tempExtractDirs.delete(extractDir);
    }
    this.documents.clear();
    await this.recoverStaleWorkspaces();
    return count;
  }

  public validateAppId(appId: string): string {
    if (typeof appId !== "string" || !/^app-[a-f0-9]{12}$/.test(appId.trim())) {
      throw new Error("Invalid application ID format.");
    }
    return appId.trim();
  }

  public async stageWorkflowDocuments(
    appId: string,
    documentIds: string[]
  ): Promise<{ stagingDir: string; stagedPaths: string[]; cleanup: () => Promise<void> }> {
    const cleanAppId = this.validateAppId(appId);
    if (!Array.isArray(documentIds) || documentIds.length === 0) {
      throw new Error("At least one document ID is required for staging.");
    }

    await fs.mkdir(this.workspaceRoot, { recursive: true });
    const realRoot = await fs.realpath(this.workspaceRoot);
    const stagingDirName = `wf-stage-${cleanAppId}-${crypto.randomUUID().slice(0, 8)}`;
    const stagingDir = path.join(realRoot, stagingDirName);
    await fs.mkdir(stagingDir, { recursive: true });
    const realStagingDir = await fs.realpath(stagingDir);

    const stagedPaths: string[] = [];
    const seenNames = new Set<string>();

    try {
      for (const docId of documentIds) {
        const doc = this.documents.get(docId);
        if (!doc) {
          throw new Error(`Document ID '${docId}' was not found in the current session.`);
        }

        const resolvedSource = await fs.realpath(doc.originalPath);
        const sizeCheck = await validateFileSize(resolvedSource);
        if (!sizeCheck.valid) {
          throw new Error(`File '${doc.name}' exceeds size limit or is empty.`);
        }
        const sigCheck = await validateFileSignature(resolvedSource);
        if (!sigCheck.valid) {
          throw new Error(`File '${doc.name}' has an invalid signature or unsupported format.`);
        }

        let filename = doc.name;
        if (seenNames.has(filename)) {
          const ext = path.extname(doc.name);
          const base = path.basename(doc.name, ext);
          filename = `${base}_${doc.id}${ext}`;
        }
        seenNames.add(filename);

        const destPath = path.resolve(realStagingDir, filename);
        if (!destPath.startsWith(realStagingDir + path.sep)) {
          throw new Error("Directory traversal detected in staged filename.");
        }

        await fs.copyFile(resolvedSource, destPath);
        stagedPaths.push(destPath);
      }
    } catch (err) {
      await fs.rm(realStagingDir, { recursive: true, force: true }).catch(() => {});
      throw err;
    }

    const cleanup = async (): Promise<void> => {
      await fs.rm(realStagingDir, { recursive: true, force: true }).catch(() => {});
    };

    return { stagingDir: realStagingDir, stagedPaths, cleanup };
  }
}
