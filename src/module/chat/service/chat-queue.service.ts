import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { ChatRoom } from '../entities/chat-room.entity.js';
import { ChatQueueJob } from '../entities/chat-queue-job.entity.js';
import { ChatQueueJobStatus, ChatRoomStatus } from '../enums/chat.enums.js';

import {
  CHAT_QUEUE_NAME,
  CHAT_QUEUE_JOB_NAME,
  CHAT_QUEUE_DEFAULT_ATTEMPTS,
  CHAT_QUEUE_BACKOFF_DELAY,
} from '../constants/chat.constants.js';
import { ChatMessages } from '../../../common/enums/message.enum.js';

@Injectable()
export class ChatQueueService {
  private readonly logger = new Logger(ChatQueueService.name);
  constructor(
    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,
    @InjectRepository(ChatQueueJob)
    private readonly chatQueueJobRepository: Repository<ChatQueueJob>,
    @InjectQueue(CHAT_QUEUE_NAME)
    private readonly chatQueue: Queue,
  ) {}

  async enqueueRoom(roomId: number): Promise<void> {
    this.logger.warn(`[QUEUE DEBUG] enqueueRoom called | roomId=${roomId}`);

    try {
      // 1. Find chat room
      const room = await this.chatRoomRepository.findOne({
        where: { id: roomId },
      });

      this.logger.debug(
        `[QUEUE DEBUG] Room fetched | ${JSON.stringify({
          roomId: room?.id,
          status: room?.status,
          expectedStatus: ChatRoomStatus.OPEN,
          assignedSupportId: room?.assignedSupportId,
        })}`,
      );

      if (!room) {
        throw new NotFoundException(ChatMessages.QUEUE_ROOM_NOT_FOUND);
      }

      // 2. Validate room status
      if (room.status !== ChatRoomStatus.OPEN) {
        throw new ConflictException(ChatMessages.QUEUE_ROOM_NOT_OPEN);
      }

      // 3. Validate support assignment
      if (room.assignedSupportId) {
        throw new ConflictException(ChatMessages.QUEUE_ROOM_ALREADY_ASSIGNED);
      }

      // 4. Find existing queue job
      let queueJob = await this.chatQueueJobRepository.findOne({
        where: { roomId },
      });

      this.logger.debug(
        `[QUEUE DEBUG] Existing queue job | ${JSON.stringify({
          id: queueJob?.id ?? null,
          status: queueJob?.status ?? null,
          attempts: queueJob?.attempts ?? null,
        })}`,
      );

      // 5. Prevent re-enqueueing completed or cancelled jobs
      if (
        queueJob?.status === ChatQueueJobStatus.COMPLETED ||
        queueJob?.status === ChatQueueJobStatus.CANCELLED
      ) {
        throw new ConflictException(ChatMessages.QUEUE_ROOM_CANNOT_REENQUEUE);
      }

      // 6. Create new database queue job
      if (!queueJob) {
        queueJob = this.chatQueueJobRepository.create({
          roomId,
          status: ChatQueueJobStatus.WAITING,
          attempts: 0,
          lastError: null,
          availableAt: new Date(),
          processedAt: null,
        });

        queueJob = await this.chatQueueJobRepository.save(queueJob);

        this.logger.log(
          `[QUEUE DEBUG] Database queue job created | jobId=${queueJob.id} | roomId=${roomId}`,
        );
      }

      // 7. Reset failed database queue job
      else if (queueJob.status === ChatQueueJobStatus.FAILED) {
        queueJob.status = ChatQueueJobStatus.WAITING;
        queueJob.attempts = 0;
        queueJob.lastError = null;
        queueJob.availableAt = new Date();
        queueJob.processedAt = null;

        queueJob = await this.chatQueueJobRepository.save(queueJob);

        this.logger.warn(`[QUEUE DEBUG] Failed job reset | roomId=${roomId}`);
      }

      // 8. Check existing BullMQ job
      const jobId = `chat-room-${roomId}`;

      const existingJob = await this.chatQueue.getJob(jobId);

      if (existingJob) {
        const state = await existingJob.getState();

        this.logger.debug(
          `[QUEUE DEBUG] Existing BullMQ job | jobId=${jobId} | state=${state}`,
        );

        if (
          state === 'waiting' ||
          state === 'active' ||
          state === 'delayed' ||
          state === 'waiting-children'
        ) {
          this.logger.warn(
            `[QUEUE DEBUG] Job already exists in BullMQ | roomId=${roomId}`,
          );

          return;
        }

        if (state === 'failed' || state === 'completed') {
          await existingJob.remove();

          this.logger.warn(
            `[QUEUE DEBUG] Old BullMQ job removed | roomId=${roomId} | state=${state}`,
          );
        }
      }

      // 9. Add job to BullMQ
      await this.chatQueue.add(
        CHAT_QUEUE_JOB_NAME,
        { roomId },
        {
          jobId,
          attempts: CHAT_QUEUE_DEFAULT_ATTEMPTS,
          backoff: {
            type: 'exponential',
            delay: CHAT_QUEUE_BACKOFF_DELAY,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );

      this.logger.log(
        `[QUEUE DEBUG] Chat room successfully added to BullMQ | roomId=${roomId} | jobId=${jobId}`,
      );
    } catch (error) {
      this.logger.error(
        `[QUEUE DEBUG] Failed to enqueue room | roomId=${roomId}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }
  async cancelRoom(roomId: number): Promise<void> {
    const queueJob = await this.chatQueueJobRepository.findOne({
      where: { roomId },
    });

    if (!queueJob) {
      throw new NotFoundException(ChatMessages.QUEUE_JOB_NOT_FOUND);
    }

    if (queueJob.status === ChatQueueJobStatus.COMPLETED) {
      throw new ConflictException(
        ChatMessages.QUEUE_JOB_COMPLETED_CANNOT_CANCEL,
      );
    }

    if (queueJob.status === ChatQueueJobStatus.CANCELLED) {
      return;
    }

    const jobId = `chat-room-${roomId}`;
    const bullJob = await this.chatQueue.getJob(jobId);

    if (bullJob) {
      const state = await bullJob.getState();

      if (state === 'active') {
        throw new ConflictException(ChatMessages.QUEUE_JOB_ALREADY_PROCESSING);
      }

      await bullJob.remove();
    }

    queueJob.status = ChatQueueJobStatus.CANCELLED;
    queueJob.processedAt = new Date();

    await this.chatQueueJobRepository.save(queueJob);

    this.logger.log(`Chat room ${roomId} assignment cancelled.`);
  }
  async findByRoomId(roomId: number): Promise<ChatQueueJob> {
    const queueJob = await this.chatQueueJobRepository.findOne({
      where: { roomId },
      relations: {
        room: true,
      },
    });

    if (!queueJob) {
      throw new NotFoundException(ChatMessages.QUEUE_JOB_NOT_FOUND);
    }

    return queueJob;
  }
}
