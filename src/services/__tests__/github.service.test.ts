import { GitHubService, GitHubServiceError } from '../github.service';
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock fetch globally
global.fetch = vi.fn();

const githubService = new GitHubService();

describe('GitHubService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseGitHubUrl', () => {
    it('should parse valid GitHub URLs correctly', () => {
      const result = githubService.parseGitHubUrl('https://github.com/facebook/react');
      expect(result).toEqual({ owner: 'facebook', repo: 'react' });
    });

    it('should handle URLs with .git suffix', () => {
      const result = githubService.parseGitHubUrl('https://github.com/facebook/react.git');
      expect(result).toEqual({ owner: 'facebook', repo: 'react' });
    });

    it('should handle URLs with branch specification', () => {
      const result = githubService.parseGitHubUrl('https://github.com/facebook/react/tree/main');
      expect(result).toEqual({ owner: 'facebook', repo: 'react', branch: 'main' });
    });

    it('should throw error for invalid URLs', () => {
      expect(() => githubService.parseGitHubUrl('invalid-url')).toThrow(GitHubServiceError);
    });

    it('should throw error for non-GitHub URLs', () => {
      expect(() => githubService.parseGitHubUrl('https://gitlab.com/user/repo')).toThrow(GitHubServiceError);
    });
  });

  describe('validateGitHubUrl', () => {
    it('should return true for valid GitHub URLs', () => {
      expect(githubService.validateGitHubUrl('https://github.com/facebook/react')).toBe(true);
    });

    it('should return false for invalid URLs', () => {
      expect(githubService.validateGitHubUrl('invalid-url')).toBe(false);
    });
  });

  describe('getRepoInfo', () => {
    it('should fetch repository info successfully', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          owner: { login: 'facebook' },
          name: 'react',
          default_branch: 'main',
          size: 1024,
          private: false,
          description: 'A declarative, efficient, and flexible JavaScript library for building user interfaces',
          html_url: 'https://github.com/facebook/react'
        })
      });

      const result = await githubService.getRepoInfo('facebook', 'react');

      expect(result).toEqual({
        owner: 'facebook',
        repo: 'react',
        defaultBranch: 'main',
        size: 1024 * 1024, // Convert from KB to bytes
        isPrivate: false,
        description: 'A declarative, efficient, and flexible JavaScript library for building user interfaces',
        url: 'https://github.com/facebook/react'
      });
    });

    it('should handle404 errors', async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found'
      });

      await expect(githubService.getRepoInfo('invalid', 'repo'))
        .rejects
        .toThrow(GitHubServiceError);
    });
  });

  describe('downloadRepository', () => {
    it('should reject repositories exceeding size limits', async () => {
      // Mock repo info to exceed size limit
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          owner: { login: 'large' },
          name: 'large-repo',
          default_branch: 'main',
          size: 200 * 1024, // 200MB - exceeds 100MB limit
 private: false
 })
      });

      await expect(githubService.downloadRepository('large', 'large-repo', { maxSize: 100 * 1024 * 1024 }))
        .rejects
        .toThrow(GitHubServiceError);
    });
  });
});
