import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

import {
  CHAT_QUEUE_NAME,
  CHAT_QUEUE_JOB_NAME,
  CHAT_QUEUE_CONCURRENCY,
} from '../constants/chat.constants.js';

import { ChatAssignmentService } from '../service/chat-assignment.service.js';

@Processor(CHAT_QUEUE_NAME, {
  concurrency: CHAT_QUEUE_CONCURRENCY,
})
export class ChatQueueProcessor extends WorkerHost {
  constructor(private readonly chatAssignmentService: ChatAssignmentService) {
    super();
  }

  async process(job: Job<{ roomId: number }>): Promise<void> {
    switch (job.name) {
      case CHAT_QUEUE_JOB_NAME: {
        const { roomId } = job.data;

        const result = await this.chatAssignmentService.assignSupport(roomId);

        if (result.assigned) {
          return;
        }

        if (result.skipped) {
          return;
        }

        throw new Error(
          `Support assignment failed for room ${roomId}: ${
            result.reason ?? 'UNKNOWN_ERROR'
          }`,
        );
      }

      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  }
}
