import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { EventBusService } from '../event-bus/event-bus.service';
import * as bcrypt from 'bcryptjs';
import { UserRole, JwtPayload, SafeUser, LoginResponse, AuthTokens } from '@cyberpulse/shared';
import { randomBytes, createHash } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
    private eventBus: EventBusService,
  ) {}

  async register(
    email: string,
    password: string,
    name: string,
    organizationId: string,
    role: UserRole = UserRole.VIEWER,
  ) {
    const existing = await this.prisma.user.findFirst({
      where: { email, organizationId },
    });
    if (existing) throw new ConflictException('Email already registered in this organization');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.prisma.user.create({
      data: { email, passwordHash, name, role, organizationId },
    });

    return this.issueTokens(user);
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { id: email } });
    if (!user) {
      const orgUser = await this.prisma.user.findFirst({ where: { email } });
      if (!orgUser) throw new UnauthorizedException('Invalid credentials');
      if (orgUser.status !== 'ACTIVE') throw new ForbiddenException('Account is ' + orgUser.status.toLowerCase());
      const valid = await bcrypt.compare(password, orgUser.passwordHash);
      if (!valid) throw new UnauthorizedException('Invalid credentials');
      await this.prisma.user.update({
        where: { id: orgUser.id },
        data: { lastLoginAt: new Date() },
      });
      return this.issueTokens(orgUser);
    }
    if (user.status !== 'ACTIVE') throw new ForbiddenException('Account is ' + user.status.toLowerCase());
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate: revoke current, issue new pair
    const newTokens = await this.issueTokens(stored.user);
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), replacedById: newTokens.refreshToken },
    });
    return newTokens;
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async me(userId: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as UserRole,
      status: user.status,
      organizationId: user.organizationId,
      lastLoginAt: user.lastLoginAt?.toISOString() || null,
      createdAt: user.createdAt.toISOString(),
    };
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    role: string;
    organizationId: string;
  }): Promise<LoginResponse & { refreshToken: string }> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role as UserRole,
      organizationId: user.organizationId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_EXPIRY', '15m'),
    });

    const refreshToken = randomBytes(40).toString('hex');
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    const expiryDays = parseInt(this.config.get('JWT_REFRESH_EXPIRY', '7d'));
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (isNaN(expiryDays) ? 7 : expiryDays));

    await this.prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: '',
        role: user.role as UserRole,
        status: 'ACTIVE',
        organizationId: user.organizationId,
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
      },
    };
  }
}
