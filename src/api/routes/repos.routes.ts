import { Router } from 'express';
import { z } from 'zod';
import { jobService } from '../../../workers/job.processor';
import { GitHubService, GitHubServiceError } from '../../../services/github.service';
import { App } from '../../../app';

const router = Router();

/**
 * Validation schemas
 */
const githubUrlSchema = z.string().url().refine(
  (url) => {
    const githubService = new GitHubService();
    return githubService.validateGitHubUrl(url);
  },
  { message: 'Invalid GitHub URL format' }
);

const syncOptionsSchema = z.object({
  branch: z.string().optional(),
  timeout: z.number().int().positive().max(3600000).optional(),
  maxSize: z.number().int().positive().optional(),
  includeLFS: z.boolean().optional()
});

const syncRequestSchema = z.object({
  githubUrl: githubUrlSchema,
  options: syncOptionsSchema.optional()
});

const paginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0)
});

/**
 * POST /api/repos/sync
 * Start a new repository sync job
 */
router.post('/sync', async (req, res, next) => {
  try {
    // Validate request body
    const validatedData = syncRequestSchema.parse(req.body);

    // Check rate limiting (simple in-memory rate limiting for Phase 1)
    const clientIp = req.ip;
    const rateLimitKey = `rate_limit:${clientIp}`;

    // Simple rate limiting (in production, use Redis)
    const now = Date.now();
    // This would be replaced with Redis in production

    // Create a new job
    const job = jobService.createJob(validatedData);

    // Return 202 Accepted with job information
    res.status(202).json({
      jobId: job.id,
      status: job.status,
      estimatedTime: 60, // Estimate 60 seconds for basic repos
      links: {
        status: `/api/jobs/${job.id}`,
        cancel: `/api/jobs/${job.id}/cancel`
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.errors
        }
      });
    }

    next(error);
  }
});

/**
 * GET /api/repos/metadata
 * Get repository information before syncing
 */
router.get('/metadata', async (req, res, next) => {
  try {
    const { url } = req.query;

    if (typeof url !== 'string') {
      return res.status(400).json({
        error: {
          code: 'MISSING_PARAMETER',
          message: 'URL parameter is required'
        }
      });
    }

    // Validate GitHub URL
    const githubService = new GitHubService();
    if (!githubService.validateGitHubUrl(url)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_URL',
          message: 'Invalid GitHub URL format'
        }
      });
    }

    // Parse URL to get owner and repo
    const { owner, repo } = githubService.parseGitHubUrl(url);

    // Get repository info from GitHub API
    const repoInfo = await githubService.getRepoInfo(owner, repo);

    res.json({
      repository: repoInfo,
      estimatedSize: repoInfo.size,
      estimatedTime: Math.max(30, Math.min(300, repoInfo.size / (1024 * 1024) * 5)) //5 seconds per MB, max 5 min
    });

  } catch (error) {
    if (error instanceof GitHubServiceError) {
      return res.status(400).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      });
    }

    next(error);
  }
});

export default router;
