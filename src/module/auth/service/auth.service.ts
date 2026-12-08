import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../user/entities/user.entity.js';
import { JwtTokenService } from './token.service.js';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from '../dto/auth.dto.js';
import {
  AuthMessages,
  UserMessages,
} from '../../../common/enums/message.enum.js';
import { Response } from 'express';
import { randomInt } from 'crypto';
import { OtpEntity } from '../../user/entities/otp.entity.js';
import { RoleEntity } from '../../RBAC/entities/role.entity.js';
import { Roles } from '../../../common/enums/role.enum.js';
import { DataSource } from 'typeorm';
import { Wallet } from '../../wallet/entities/wallet.entity.js';
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(OtpEntity)
    private readonly otpRepository: Repository<OtpEntity>,
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,
    private readonly dataSource: DataSource,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  async register(registerDto: RegisterDto) {
    const {
      firstName,
      lastName,
      phoneNumber,
      email,
      username,
      password,
      confirmPassword,
    } = registerDto;

    this.validatePasswords(password, confirmPassword);

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedPhone = phoneNumber.trim();

    await this.ensureUserDoesNotExist({
      email: normalizedEmail,
      username: normalizedUsername,
      phoneNumber: normalizedPhone,
    });

    const hashedPassword = await bcrypt.hash(password, 12);

    const savedUser = await this.dataSource.transaction(async (manager) => {
      // Prevent simultaneous registrations from both becoming the first user.
      await manager.query('SELECT pg_advisory_xact_lock($1)', [7242026]);

      const userRepository = manager.getRepository(User);
      const roleRepository = manager.getRepository(RoleEntity);
      const walletRepository = manager.getRepository(Wallet);

      const userCount = await userRepository.count();

      const roleName = userCount === 0 ? Roles.SUPER_ADMIN : Roles.USER;

      const role = await roleRepository.findOne({
        where: { name: roleName },
      });

      if (!role) {
        throw new NotFoundException(
          `Role ${roleName} not found. Please seed roles first.`,
        );
      }

      // Create user.
      const user = userRepository.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: normalizedPhone,
        email: normalizedEmail,
        username: normalizedUsername,
        password: hashedPassword,
        roleId: role.id,
        role,
      });

      const savedUser = await userRepository.save(user);

      // Create wallet for the registered user.
      const wallet = walletRepository.create({
        userId: savedUser.id,
        balance: '0',
        currency: 'IRR',
        isActive: true,
      });

      await walletRepository.save(wallet);

      return savedUser;
    });

    const tokens = await this.jwtTokenService.generateTokens(savedUser.id);

    return {
      user: {
        id: savedUser.id,
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        phoneNumber: savedUser.phoneNumber,
        email: savedUser.email,
        username: savedUser.username,
        role: savedUser.role?.name,
        createdAt: savedUser.createdAt,
      },
      ...tokens,
    };
  }
  async login(loginDto: LoginDto) {
    const identifier = loginDto.identifier.trim().toLowerCase();

    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where(
        'LOWER(user.email) = :identifier OR LOWER(user.username) = :identifier',
        { identifier },
      )
      .getOne();

    if (!user) {
      throw new UnauthorizedException(AuthMessages.INVALID_CREDENTIALS);
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(AuthMessages.INVALID_CREDENTIALS);
    }

    const tokens = await this.jwtTokenService.generateTokens(user.id);

    return {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        email: user.email,
        username: user.username,
        createdAt: user.createdAt,
      },
      ...tokens,
    };
  }
  async logout(userId: number, response: Response) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException(UserMessages.USER_NOT_FOUND);
    }

    response.clearCookie('access_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    response.clearCookie('refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return {
      message: AuthMessages.LOGOUT_SUCCESS,
    };
  }
  private validatePasswords(password: string, confirmPassword: string): void {
    if (password !== confirmPassword) {
      throw new UnprocessableEntityException(AuthMessages.PASSWORD_MISMATCH);
    }
  }
  private async ensureUserDoesNotExist(userData: {
    email: string;
    username: string;
    phoneNumber: string;
  }): Promise<void> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: userData.email },
        { username: userData.username },
        { phoneNumber: userData.phoneNumber },
      ],
      select: {
        id: true,
        email: true,
        username: true,
        phoneNumber: true,
      },
    });

    if (!existingUser) {
      return;
    }

    if (existingUser.email === userData.email) {
      throw new ConflictException(AuthMessages.EMAIL_ALREADY_EXISTS);
    }

    if (existingUser.username === userData.username) {
      throw new ConflictException(AuthMessages.USERNAME_ALREADY_EXISTS);
    }

    throw new ConflictException(AuthMessages.PHONE_ALREADY_EXISTS);
  }
  async verifyAccessToken(token: string) {
    try {
      return await this.jwtTokenService.verifyAccessToken(token);
    } catch {
      throw new UnauthorizedException(AuthMessages.INVALID_TOKEN);
    }
  }
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const email = forgotPasswordDto.email.trim().toLowerCase();

    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      return {
        message:
          'اگر این ایمیل در سیستم ثبت شده باشد، کد بازیابی ارسال خواهد شد',
      };
    }

    // Generate a six-digit OTP
    const otpCode = randomInt(100000, 1000000).toString();

    // OTP expiration: 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    let otp = await this.otpRepository.findOne({
      where: { userId: user.id },
    });

    if (otp) {
      otp.code = otpCode;
      otp.expiresIn = expiresAt;
      otp.method = 'email';
    } else {
      otp = this.otpRepository.create({
        userId: user.id,
        code: otpCode,
        expiresIn: expiresAt,
        method: 'email',
      });
    }

    await this.otpRepository.save(otp);

    return {
      message: 'کد بازیابی رمز عبور با موفقیت ایجاد شد',
      ...(process.env.NODE_ENV !== 'production' && {
        developmentOtp: otpCode,
      }),
    };
  }
  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const email = resetPasswordDto.email.trim().toLowerCase();

    this.validatePasswords(
      resetPasswordDto.newPassword,
      resetPasswordDto.confirmPassword,
    );

    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException(AuthMessages.OTP_INVALID);
    }

    const otp = await this.otpRepository.findOne({
      where: { userId: user.id },
    });

    if (!otp) {
      throw new UnauthorizedException(AuthMessages.OTP_NOT_FOUND);
    }

    if (otp.expiresIn.getTime() < Date.now()) {
      await this.otpRepository.delete(otp.id);

      throw new UnauthorizedException(AuthMessages.OTP_EXPIRED);
    }

    if (resetPasswordDto.code !== otp.code) {
      throw new UnauthorizedException(AuthMessages.OTP_INVALID);
    }

    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 12);

    user.password = hashedPassword;

    await this.userRepository.save(user);

    await this.otpRepository.delete(otp.id);

    return {
      message: AuthMessages.PASSWORD_RESET_SUCCESS,
    };
  }
}
