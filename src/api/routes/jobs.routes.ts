import { Router } from 'express';
import { z } from 'zod';
import { jobService } from '../../../workers/job.processor';

const router = Router();

/**
 * Validation schemas
 */
const jobIdSchema = z.string().regex(/^job_[a-zA-Z0-9_]+$/, {
  message: 'Invalid job ID format'
});

const paginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0)
});

/**
 * GET /api/jobs
 * List all jobs with pagination
 */
router.get('/', (req, res, next) => {
  try {
    const validatedData = paginationSchema.parse(req.query);

    const jobs = jobService.getJobs(validatedData.limit, validatedData.offset);
    const total = jobService['jobs'].size; // Access private property for total count

    res.json({
      jobs,
      pagination: {
        limit: validatedData.limit,
        offset: validatedData.offset,
        total
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid pagination parameters',
          details: error.errors
        }
      });
    }

    next(error);
  }
});

/**
 * GET /api/jobs/:jobId
 * Get job status and details
 */
router.get('/:jobId', (req, res, next) => {
  try {
    const validatedData = jobIdSchema.parse(req.params.jobId);

    const job = jobService.getJob(validatedData);

    if (!job) {
      return res.status(404).json({
        error: {
          code: 'JOB_NOT_FOUND',
          message: `Job ${validatedData} not found`
        }
      });
    }

    // Format the response
    const response: any = {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      stage: job.stage,
      githubUrl: job.githubUrl,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt
    };

    // Add result data if job is completed
    if (job.status === 'completed' && job.quarkShareUrl) {
      response.result = {
        quarkShareUrl: job.quarkShareUrl,
        expiresAt: job.completedAt ? new Date(job.completedAt.getTime() + 7 * 24 * 60 * 60 * 1000) : undefined, // 7 days expiry
        fileSize: 0, // Would be set from actual file size
 repositoryName: job.repoInfo?.owner && job.repoInfo?.repo
          ? `${job.repoInfo.owner}/${job.repoInfo.repo}`
          : undefined
      };
    }

    // Add error data if job failed
    if (job.status === 'failed' && job.error) {
      response.error = job.error;
    }

    res.json(response);

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid job ID format',
          details: error.errors
        }
      });
    }

    next(error);
  }
});

/**
 * DELETE /api/jobs/:jobId/cancel
 * Cancel a running job
 */
router.delete('/:jobId/cancel', (req, res, next) => {
  try {
    const validatedData = jobIdSchema.parse(req.params.jobId);

    const success = jobService.cancelJob(validatedData);

    if (!success) {
      return res.status(404).json({
        error: {
          code: 'JOB_NOT_FOUND_OR_COMPLETED',
          message: `Job ${validatedData} not found, already completed, or cannot be cancelled`
        }
      });
    }

    res.json({
      message: `Job ${validatedData} cancelled successfully`
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid job ID format',
          details: error.errors
        }
      });
    }

    next(error);
  }
});

export default router;
