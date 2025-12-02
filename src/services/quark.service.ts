import { Readable } from 'stream';

/**
 * Quark Cloud Drive file information
 */
export interface QuarkFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  createdAt: Date;
  updatedAt: Date;
  path: string;
}

/**
 * Quark upload options
 */
export interface QuarkUploadOptions {
  folderId?: string; // Target folder ID (optional)
  conflictResolution?: 'overwrite' | 'rename' | 'skip';
  metadata?: Record<string, any>;
}

/**
 * Quark upload result
 */
export interface QuarkUploadResult {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdAt: Date;
  path: string;
}

/**
 * Quark sharing options
 */
export interface QuarkShareOptions {
  password?: string;
  expiresAt?: Date;
  accessType?: 'public' | 'password' | 'email';
  maxDownloads?: number;
  description?: string;
}

/**
 * Quark sharing result
 */
export interface QuarkShareResult {
  shareUrl: string;
  shareId: string;
  password?: string;
  expiresAt?: Date;
  accessType: 'public' | 'password' | 'email';
  maxDownloads?: number;
  createdAt: Date;
  description?: string;
}

/**
 * Quark authentication configuration
 */
export interface QuarkAuthConfig {
  type: 'oauth2' | 'api_key' | 'session' | 'bearer';
  credentials: {
    clientId?: string;
    clientSecret?: string;
    apiKey?: string;
    accessToken?: string;
    refreshToken?: string;
    sessionId?: string;
  };
  options?: Record<string, any>;
}

/**
 * Quark service error
 */
export class QuarkServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'QuarkServiceError';
  }
}

/**
 * Abstract Quark Service interface
 * This provides a clean abstraction that can be implemented with different authentication methods
 */
export interface QuarkService {
  /**
   * Upload a file to Quark Cloud Drive
   */
  uploadFile(
    fileStream: Readable,
    fileName: string,
    options?: QuarkUploadOptions
  ): Promise<QuarkUploadResult>;

  /**
   * Generate a sharing link for a file
   */
  generateShareLink(
    fileId: string,
    options?: QuarkShareOptions
  ): Promise<QuarkShareResult>;

  /**
   * Authenticate with Quark (implementation specific)
   */
  authenticate(config: QuarkAuthConfig): Promise<void>;

  /**
   * List files in Quark (for debugging/admin)
   */
  listFiles(limit?: number, offset?: number): Promise<QuarkFile[]>;

  /**
   * Delete a file from Quark (cleanup)
   */
  deleteFile(fileId: string): Promise<void>;

  /**
   * Check if the service is authenticated and ready
   */
  isAuthenticated(): boolean;

  /**
   * Get authentication status
   */
  getAuthStatus(): Promise<{
    authenticated: boolean;
    userInfo?: Record<string, any>;
    expiresAt?: Date;
  }>;
}

/**
 * Abstract base implementation with common functionality
 */
export abstract class AbstractQuarkService implements QuarkService {
  protected authenticated = false;
  protected authConfig: QuarkAuthConfig | null = null;
  protected authExpiresAt: Date | null = null;
  protected userInfo: Record<string, any> | null = null;

  /**
   * Template method for authentication flow
   */
  async authenticate(config: QuarkAuthConfig): Promise<void> {
    try {
      this.authConfig = config;

      // Call the specific authentication implementation
      await this.performAuthentication(config);

      this.authenticated = true;

      // Refresh user info after successful auth
      this.userInfo = await this.fetchUserInfo();

      // Set expiration if applicable
      if (config.type === 'oauth2' || config.type === 'bearer') {
        // OAuth2/bearer tokens typically have expiration
        this.authExpiresAt = this.calculateTokenExpiration(config);
      }

    } catch (error) {
      this.authenticated = false;
      this.authExpiresAt = null;
      this.userInfo = null;

      if (error instanceof QuarkServiceError) {
        throw error;
      }

      throw new QuarkServiceError(
        'AUTH_FAILED',
        'Authentication with Quark failed',
        { originalError: error }
      );
    }
  }

  /**
   * Check if service is authenticated and not expired
   */
  isAuthenticated(): boolean {
    if (!this.authenticated || !this.authExpiresAt) {
      return false;
    }

    // Check if token has expired
    return new Date() < this.authExpiresAt;
  }

  /**
   * Get current authentication status
   */
  async getAuthStatus(): Promise<{
    authenticated: boolean;
    userInfo?: Record<string, any>;
    expiresAt?: Date;
  }> {
    if (!this.isAuthenticated()) {
      return { authenticated: false };
    }

    // Refresh user info if needed
    if (!this.userInfo) {
      this.userInfo = await this.fetchUserInfo();
    }

    return {
      authenticated: true,
      userInfo: this.userInfo,
      expiresAt: this.authExpiresAt || undefined
    };
  }

  /**
   * Perform the actual authentication (to be implemented by subclasses)
   */
  protected abstract performAuthentication(config: QuarkAuthConfig): Promise<void>;

  /**
   * Fetch user information after authentication
   */
  protected abstract fetchUserInfo(): Promise<Record<string, any> | null>;

  /**
   * Calculate token expiration time
   */
  protected calculateTokenExpiration(config: QuarkAuthConfig): Date {
    // Default: 1 hour for most tokens
    const expiresIn = config.options?.expiresIn || 3600;
    return new Date(Date.now() + (expiresIn * 1000));
  }

  /**
   * Upload a file to Quark Cloud Drive
   */
  abstract uploadFile(
    fileStream: Readable,
    fileName: string,
    options?: QuarkUploadOptions
  ): Promise<QuarkUploadResult>;

  /**
   * Generate a sharing link for a file
   */
  abstract generateShareLink(
    fileId: string,
    options?: QuarkShareOptions
  ): Promise<QuarkShareResult>;

  /**
   * List files in Quark (for debugging/admin)
   */
  abstract listFiles(limit?: number, offset?: number): Promise<QuarkFile[]>;

  /**
   * Delete a file from Quark (cleanup)
   */
  abstract deleteFile(fileId: string): Promise<void>;
}

/**
 * Placeholder implementation for development/testing
 * This will be replaced with actual Quark API integration later
 */
export class MockQuarkService extends AbstractQuarkService {
  private mockFiles: Map<string, QuarkFile> = new Map();
  private mockShares: Map<string, QuarkShareResult> = new Map();
  private fileCounter = 0;
  private shareCounter = 0;

  protected async performAuthentication(config: QuarkAuthConfig): Promise<void> {
    // Mock authentication - always succeeds for demo purposes
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  protected async fetchUserInfo(): Promise<Record<string, any> | null> {
    return {
      id: 'mock-user-123',
      name: 'Mock User',
      email: 'mock@example.com'
    };
  }

  async uploadFile(
    fileStream: Readable,
    fileName: string,
    options?: QuarkUploadOptions
  ): Promise<QuarkUploadResult> {
    if (!this.isAuthenticated()) {
      throw new QuarkServiceError(
        'NOT_AUTHENTICATED',
        'Must authenticate before uploading files'
      );
    }

    // Mock file size (in a real implementation, we'd get this from the stream)
    const mockFileSize = 1024 * 1024; // 1MB

    const fileId = `file_${++this.fileCounter}`;
    const now = new Date();

    const file: QuarkFile = {
      id: fileId,
      name: fileName,
      size: mockFileSize,
      mimeType: 'application/zip',
      createdAt: now,
      updatedAt: now,
      path: `/uploads/${fileName}`
    };

    this.mockFiles.set(fileId, file);

    return {
      fileId,
      fileName,
      fileSize: mockFileSize,
      mimeType: 'application/zip',
      createdAt: now,
      path: `/uploads/${fileName}`
    };
  }

  async generateShareLink(
    fileId: string,
    options?: QuarkShareOptions
  ): Promise<QuarkShareResult> {
    if (!this.mockFiles.has(fileId)) {
      throw new QuarkServiceError(
        'FILE_NOT_FOUND',
        `File with ID ${fileId} not found`
      );
    }

    const shareId = `share_${++this.shareCounter}`;
    const now = new Date();

    // Generate a mock share URL
    const shareUrl = `https://quark.example.com/s/${shareId}`;

    const shareResult: QuarkShareResult = {
      shareUrl,
      shareId,
      password: options?.password,
      expiresAt: options?.expiresAt,
      accessType: options?.accessType || 'public',
      maxDownloads: options?.maxDownloads,
      createdAt: now,
      description: options?.description
    };

    this.mockShares.set(shareId, shareResult);

    return shareResult;
  }

  async listFiles(limit = 10, offset = 0): Promise<QuarkFile[]> {
    const files = Array.from(this.mockFiles.values());
    return files.slice(offset, offset + limit);
  }

  async deleteFile(fileId: string): Promise<void> {
    if (!this.mockFiles.has(fileId)) {
      throw new QuarkServiceError(
        'FILE_NOT_FOUND',
        `File with ID ${fileId} not found`
      );
    }

    this.mockFiles.delete(fileId);
  }
}

// Export a singleton instance for development
export const quarkService = new MockQuarkService();
