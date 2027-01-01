import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { User } from '../../user/entities/user.entity.js';
import { RoleEntity } from '../entities/role.entity.js';
import { PermissionEntity } from '../entities/permission.entity.js';

import { ChatSupportAgent } from '../../chat/entities/chat-support-agent.entity.js';

import { CreateRbacDto, CreateRoleDto } from '../dto/rbac.dto.js';

import { RbacMessages } from '../../../common/enums/message.enum.js';

const SUPPORT_ROLE = 'support';
const SUPER_ADMIN_ROLE = 'super_admin';
const DEFAULT_MAX_ACTIVE_CHATS = 5;

@Injectable()
export class RbacService {
  private readonly logger = new Logger(RbacService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

    @InjectRepository(PermissionEntity)
    private readonly permissionRepo: Repository<PermissionEntity>,

    private readonly dataSource: DataSource,
  ) {}

  async canAccess(
    userId: number,
    requiredPermissions: string[],
  ): Promise<boolean> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: {
        role: {
          permissions: true,
        },
      },
      select: {
        id: true,
        role: {
          id: true,
          name: true,
          permissions: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!user) {
      return false;
    }

    const userPermissions =
      user.role?.permissions?.map((permission) => permission.name) ?? [];

    if (userPermissions.includes('all')) {
      return true;
    }

    return requiredPermissions.every((permission) =>
      userPermissions.includes(permission),
    );
  }
  async createRole(dto: CreateRoleDto) {
    const existing = await this.roleRepository.findOne({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException('این نقش قبلاً وجود دارد');
    }

    const role = this.roleRepository.create({
      name: dto.name,
    });

    return this.roleRepository.save(role);
  }
  async findAllPermissions() {
    return this.permissionRepo.find({
      relations: {
        roles: true,
      },
    });
  }
  async assignPermissionToRole(roleId: number, permissionId: number) {
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
      relations: {
        permissions: true,
      },
    });

    if (!role) {
      throw new NotFoundException(RbacMessages.NOTFOUND_ROLE);
    }

    const permission = await this.permissionRepo.findOne({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new NotFoundException(RbacMessages.NOTFOUND_PERMISSION);
    }

    const alreadyHasPermission = role.permissions.some(
      (item) => item.id === permission.id,
    );

    if (alreadyHasPermission) {
      throw new ConflictException(RbacMessages.ALREADY_PERMISSION);
    }

    role.permissions.push(permission);

    const savedRole = await this.roleRepository.save(role);

    return {
      message: RbacMessages.PERMISSION_ASSIGNED_SUCCESSFULLY,
      data: {
        roleId: savedRole.id,
        roleName: savedRole.name,
        permissionId: permission.id,
        permissionName: permission.name,
      },
    };
  }
  async removePermissionFromRole(roleId: number, permissionId: number) {
    const role = await this.roleRepository.findOne({
      where: { id: roleId },
      relations: {
        permissions: true,
      },
    });

    if (!role) {
      throw new NotFoundException(`Role با آیدی ${roleId} پیدا نشد`);
    }

    role.permissions = role.permissions.filter(
      (permission) => permission.id !== permissionId,
    );

    return this.roleRepository.save(role);
  }
  async getRoleById(id: number) {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: {
        permissions: true,
      },
    });

    if (!role) {
      throw new NotFoundException(`Role با آیدی ${id} پیدا نشد`);
    }

    return role;
  }
  async getAllRoles() {
    return this.roleRepository.find();
  }
  async createPermission(dto: CreateRbacDto) {
    const existing = await this.permissionRepo.findOne({
      where: { name: dto.name },
    });

    if (existing) {
      throw new ConflictException(RbacMessages.PERMISSION_ALREADY_EXISTS);
    }

    const permission = this.permissionRepo.create({
      name: dto.name,
      description: dto.description,
    });

    return this.permissionRepo.save(permission);
  }
  async deleteRole(id: number) {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: {
        permissions: true,
      },
    });

    if (!role) {
      throw new NotFoundException(RbacMessages.NOTFOUND_ROLE);
    }

    role.permissions = [];

    await this.roleRepository.save(role);

    const result = await this.roleRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException(RbacMessages.NOTFOUND_ROLE);
    }

    return {
      message: RbacMessages.ROLE_DELETED_SUCCESSFULLY,
    };
  }
  /**
   * Assign role to user and synchronize ChatSupportAgent.
   *
   * All database changes are executed in one transaction.
   */
  async assignRoleToUser(userId: number, roleId: number) {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const userRepository = manager.getRepository(User);
      const roleRepository = manager.getRepository(RoleEntity);
      const agentRepository = manager.getRepository(ChatSupportAgent);

      // 1. Find user and current role
      const user = await userRepository.findOne({
        where: { id: userId },
        relations: {
          role: true,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!user) {
        throw new NotFoundException('کاربر موردنظر یافت نشد');
      }

      const currentRoleName = user.role?.name?.trim().toLowerCase() ?? null;

      // 2. Protect Super Admin account
      if (currentRoleName === SUPER_ADMIN_ROLE) {
        throw new ForbiddenException(
          'امکان تغییر نقش حساب Super Admin وجود ندارد',
        );
      }

      // 3. Find requested role
      const role = await roleRepository.findOne({
        where: { id: roleId },
      });

      if (!role) {
        throw new NotFoundException(RbacMessages.NOTFOUND_ROLE);
      }

      const newRoleName = role.name.trim().toLowerCase();

      // 4. Prevent assigning Super Admin
      if (newRoleName === SUPER_ADMIN_ROLE) {
        throw new ForbiddenException(
          'امکان اختصاص نقش Super Admin از این مسیر وجود ندارد',
        );
      }

      const isSupportRole = newRoleName === SUPPORT_ROLE;

      const wasSupportRole = currentRoleName === SUPPORT_ROLE;

      // 5. Find existing Chat Support Agent
      const existingAgent = await agentRepository.findOne({
        where: { userId },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      // 6. Handle same-role assignment
      if (user.role?.id === role.id) {
        // Repair missing ChatSupportAgent if user is support
        if (isSupportRole && !existingAgent) {
          const agent = agentRepository.create({
            userId,
            isAvailable: true,
            maxActiveChats: DEFAULT_MAX_ACTIVE_CHATS,
            lastAssignedAt: null,
          });

          await agentRepository.save(agent);

          this.logger.log(
            `Chat support agent created for existing support user | User: ${userId}`,
          );

          return {
            message: 'پروفایل پشتیبان با موفقیت ایجاد شد',
            data: {
              userId,
              roleId: role.id,
              roleName: role.name,
              supportAgentCreated: true,
            },
          };
        }

        throw new ConflictException(
          'این نقش از قبل به کاربر اختصاص داده شده است',
        );
      }

      // 7. Assign new role
      user.role = role;

      const updatedUser = await userRepository.save(user);

      let supportAgentCreated = false;
      let supportAgentUpdated = false;

      // 8. User becomes a support agent
      if (isSupportRole) {
        if (!existingAgent) {
          const agent = agentRepository.create({
            userId,
            isAvailable: true,
            maxActiveChats: DEFAULT_MAX_ACTIVE_CHATS,
            lastAssignedAt: null,
          });

          await agentRepository.save(agent);

          supportAgentCreated = true;

          this.logger.log(`Chat support agent created | User: ${userId}`);
        } else {
          // Reactivate when the user is newly assigned support role
          existingAgent.isAvailable = true;

          await agentRepository.save(existingAgent);

          supportAgentUpdated = true;

          this.logger.log(`Chat support agent activated | User: ${userId}`);
        }
      }

      // 9. User loses support role
      if (wasSupportRole && !isSupportRole && existingAgent) {
        existingAgent.isAvailable = false;

        await agentRepository.save(existingAgent);

        supportAgentUpdated = true;

        this.logger.warn(
          `Chat support agent deactivated after role change | User: ${userId}`,
        );
      }

      // 10. Result
      this.logger.log(
        `User role updated | User: ${userId} | ${currentRoleName} -> ${newRoleName}`,
      );

      return {
        message: 'نقش کاربر با موفقیت تغییر کرد',
        data: {
          userId: updatedUser.id,
          roleId: role.id,
          roleName: role.name,
          supportAgentCreated,
          supportAgentUpdated,
        },
      };
    });
  }
}
