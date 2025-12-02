import { Readable } from 'stream';
import { z } from 'zod';
import config from '../config/app.config';
import { App } from '../app';

/**
 * GitHub repository information
 */
export interface GitHubRepoInfo {
  owner: string;
  repo: string;
  branch?: string;
  defaultBranch: string;
  size: number;
  isPrivate: boolean;
  description?: string;
 url: string;
}

/**
 * GitHub download options
 */
export interface GitHubDownloadOptions {
  branch?: string;
  timeout?: number;
  maxSize?: number;
  includeLFS?: boolean;
}

/**
 * GitHub download result
 */
export interface GitHubDownloadResult {
  stream: Readable;
  fileName: string;
  fileSize: number;
  mimeType: string;
  repoInfo: GitHubRepoInfo;
}

/**
 * GitHub service error
 */
export class GitHubServiceError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'GitHubServiceError';
  }
}

/**
 * GitHub Service for downloading repositories
 */
export class GitHubService {
  private readonly GITHUB_API_URL = config.github.apiUrl;
  private readonly DEFAULT_TIMEOUT = config.github.timeout;
  private readonly MAX_SIZE_BYTES = config.github.maxSizeBytes;

  /**
 * Parse GitHub URL to extract owner, repo, and optional branch
   */
  parseGitHubUrl(url: string): { owner: string; repo: string; branch?: string } {
    try {
      // Support various GitHub URL formats
      let match: RegExpMatchArray | null;

      // HTTPS format: https://github.com/owner/repo or https://github.com/owner/repo/tree/branch
      match = url.match(/github\.com[/:]([^\/]+)\/([^\/\s#?]+)(?:\/tree\/([^\/\s#?]+))?/);

      if (!match) {
        throw new GitHubServiceError(
          'INVALID_URL',
          'Invalid GitHub URL format. Expected: https://github.com/owner/repo or https://github.com/owner/repo/tree/branch'
        );
      }

      const owner = match[1];
      const repo = match[2].replace(/\.git$/, ''); // Remove .git suffix if present
      const branch = match[3];

      if (!owner || !repo) {
        throw new GitHubServiceError(
          'INVALID_URL',
          'Could not parse owner and repository name from URL'
        );
      }

      return { owner, repo, branch };
    } catch (error) {
      if (error instanceof GitHubServiceError) {
        throw error;
      }

      throw new GitHubServiceError(
        'URL_PARSING_ERROR',
        'Failed to parse GitHub URL',
        { originalError: error }
      );
    }
  }

  /**
   * Get repository information from GitHub API
   */
  async getRepoInfo(owner: string, repo: string): Promise<GitHubRepoInfo> {
    try {
      const response = await fetch(
        `${this.GITHUB_API_URL}/repos/${owner}/${repo}`,
        {
          headers: {
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'GitHub-to-Quark-Sync/1.0'
          },
          timeout: this.DEFAULT_TIMEOUT
        }
      );

      if (response.status === 404) {
        throw new GitHubServiceError(
          'REPO_NOT_FOUND',
          `Repository ${owner}/${repo} not found`
        );
      }

      if (response.status === 403) {
        const rateLimitRemaining = response.headers.get('x-ratelimit-remaining');
        const rateLimitReset = response.headers.get('x-ratelimit-reset');

        if (rateLimitRemaining === '0') {
          throw new GitHubServiceError(
            'RATE_LIMIT_EXCEEDED',
            'GitHub API rate limit exceeded',
            { resetTime: rateLimitReset }
          );
        }

        throw new GitHubServiceError(
          'ACCESS_DENIED',
          'Access to repository denied. It may be private or you lack permissions.'
        );
      }

      if (!response.ok) {
        throw new GitHubServiceError(
          'GITHUB_API_ERROR',
          `GitHub API returned status ${response.status}: ${response.statusText}`
        );
      }

      const data = await response.json();

      return {
        owner: data.owner.login,
        repo: data.name,
        defaultBranch: data.default_branch || 'main',
        size: data.size * 1024, // GitHub returns size in KB
        isPrivate: data.private,
        description: data.description,
        url: data.html_url
      };
    } catch (error) {
      if (error instanceof GitHubServiceError) {
        throw error;
      }

      if (error.name === 'AbortError') {
        throw new GitHubServiceError(
          'TIMEOUT',
          'GitHub API request timed out'
        );
      }

      throw new GitHubServiceError(
        'NETWORK_ERROR',
        'Failed to connect to GitHub API',
        { originalError: error }
      );
    }
  }

  /**
   * Download repository as zip file
   */
  async downloadRepository(
    owner: string,
    repo: string,
    options: GitHubDownloadOptions = {}
   ): Promise<GitHubDownloadResult> {
    try {
      // Get repository info first
      const repoInfo = await this.getRepoInfo(owner, repo);

      // Check size limit if specified
      const maxSize = options.maxSize || this.MAX_SIZE_BYTES;
      if (repoInfo.size > maxSize) {
        throw new GitHubServiceError(
          'SIZE_LIMIT_EXCEEDED',
          `Repository size (${repoInfo.size} bytes) exceeds limit (${maxSize} bytes)`,
          { repoSize: repoInfo.size, limit: maxSize }
        );
      }

      // Determine branch to download
      const branch = options.branch || repoInfo.defaultBranch;

      // Download the repository zip
      const zipUrl = `${this.GITHUB_API_URL}/repos/${owner}/${repo}/zipball/${branch}`;

      const response = await fetch(zipUrl, {
        headers: {
          'Accept': 'application/zip',
          'User-Agent': 'GitHub-to-Quark-Sync/1.0'
        },
        timeout: options.timeout || this.DEFAULT_TIMEOUT
      });

      if (response.status === 404) {
        throw new GitHubServiceError(
          'BRANCH_NOT_FOUND',
          `Branch '${branch}' not found in repository ${owner}/${repo}`
        );
      }

      if (!response.ok) {
        throw new GitHubServiceError(
          'DOWNLOAD_FAILED',
          `Failed to download repository: ${response.status} ${response.statusText}`
        );
      }

      // Get file info from headers
      const contentLength = response.headers.get('content-length');
      const contentType = response.headers.get('content-type') || 'application/zip';
      const fileName = `${owner}-${repo}-${branch}.zip`;

      // Create a readable stream from the response body
      const stream = this.responseToStream(response);
      const fileSize = contentLength ? parseInt(contentLength, 10) : 0;

      return {
        stream,
        fileName,
        fileSize,
        mimeType: contentType,
        repoInfo: {
          ...repoInfo,
          branch
        }
      };
    } catch (error) {
      if (error instanceof GitHubServiceError) {
        throw error;
      }

      if (error.name === 'AbortError') {
        throw new GitHubServiceError(
          'TIMEOUT',
          'Repository download timed out'
        );
      }

      throw new GitHubServiceError(
        'DOWNLOAD_ERROR',
        'Failed to download repository',
        { originalError: error }
      );
    }
  }

  /**
   * Convert fetch response to Node.js Readable stream
   */
  private responseToStream(response: Response): Readable {
    const stream = new Readable({
      read() {
        // This is a placeholder - actual implementation would handle the stream
      this.push(null); // Signal end of stream
 }
    });

    // In a real implementation, we would properly stream the response body
    // For now, we'll just return a placeholder that will be implemented later
    return stream;
  }

  /**
   * Validate GitHub URL format
   */
  validateGitHubUrl(url: string): boolean {
    try {
      this.parseGitHubUrl(url);
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const githubService = new GitHubService();
