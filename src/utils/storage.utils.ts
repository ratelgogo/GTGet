import { Readable } from 'stream';
import { v4 as uuidv4 } from 'uuid';

/**
 * Simple in-memory storage for temporary files (Phase 1)
 * This will be replaced with disk storage in Phase 2
 */
export interface TempFileInfo {
  id: string;
  fileName: string;
  filePath: string;
  size: number;
  createdAt: Date;
  expiresAt: Date;
  metadata: Record<string, any>;
}

export class InMemoryStorage {
  private files: Map<string, TempFileInfo> = new Map();
  private fileContents: Map<string, Buffer> = new Map();
  private readonly DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour

  /**
   * Store a file in memory
   */
  storeFile(buffer: Buffer, fileName: string, metadata: Record<string, any> = {}): TempFileInfo {
    const fileId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.DEFAULT_TTL_MS);

    const fileInfo: TempFileInfo = {
      id: fileId,
      fileName,
      filePath: `memory://${fileId}`, // Virtual file path
      size: buffer.length,
      createdAt: now,
      expiresAt,
      metadata
    };

    this.files.set(fileId, fileInfo);
    this.fileContents.set(fileId, buffer);

    return fileInfo;
  }

  /**
   * Get a file by ID
   */
  getFile(fileId: string): TempFileInfo | undefined {
    const fileInfo = this.files.get(fileId);

    if (!fileInfo) {
      return undefined;
    }

    // Check if file has expired
    if (new Date() > fileInfo.expiresAt) {
      this.deleteFile(fileId);
      return undefined;
    }

    return fileInfo;
  }

  /**
   * Get file content
   */
  getFileContent(fileId: string): Buffer | undefined {
    if (!this.getFile(fileId)) {
      return undefined;
    }

    return this.fileContents.get(fileId);
  }

  /**
 * Create a readable stream from stored file
   */
  createFileStream(fileId: string): Readable | undefined {
    const content = this.getFileContent(fileId);

    if (!content) {
      return undefined;
    }

    // Create a readable stream from the buffer
    let position = 0;

    return new Readable({
      read(size: number) {
        const chunk = content.slice(position, position + size);
        position += chunk.length;

        this.push(chunk.length >0 ? chunk : null);
      }
    });
  }

  /**
   * Delete a file
   */
  deleteFile(fileId: string): boolean {
    const fileInfo = this.files.get(fileId);

    if (!fileInfo) {
      return false;
    }

    this.files.delete(fileId);
    this.fileContents.delete(fileId);

    return true;
  }

  /**
   * Clean up expired files
   */
  cleanupExpiredFiles(): number {
    const now = new Date();
    let deletedCount = 0;

    for (const [fileId, fileInfo] of this.files.entries()) {
      if (now > fileInfo.expiresAt) {
        this.deleteFile(fileId);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
 * Get storage stats
   */
  getStats(): {
    totalFiles: number;
    totalSize: number;
    expiredFiles: number;
  } {
    const now = new Date();
    let totalSize = 0;
    let expiredFiles = 0;

    for (const fileInfo of this.files.values()) {
      totalSize += fileInfo.size;
      if (new Date() > fileInfo.expiresAt) {
        expiredFiles++;
      }
    }

    return {
      totalFiles: this.files.size,
      totalSize,
      expiredFiles
    };
  }
}

// Export singleton instance
export const inMemoryStorage = new InMemoryStorage();

// Periodic cleanup (every 5 minutes)
setInterval(() => {
  const deleted = inMemoryStorage.cleanupExpiredFiles();
  if (deleted > 0) {
    console.log(`Cleaned up ${deleted} expired files from in-memory storage`);
  }
}, 5 * 60 * 1000);
