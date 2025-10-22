import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { UsersService, SafeUser } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Signup a new user
   */
  async signup(
    fullName: string,
    email: string,
    password: string,
  ): Promise<SafeUser> {
    // Check if user already exists
    Logger.log(fullName);
    Logger.log(email);
    Logger.log(password);
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new UnauthorizedException('Email already in use');
    }

    const newUser = await this.usersService.create(fullName, email, password);
    Logger.log(`New user signed up: ${newUser.email}`);
    return newUser;
  }

  /**
   * Login an existing user
   */
  async login(
    email: string,
    password: string,
  ): Promise<{ access_token: string }> {
    const user: SafeUser | null = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user.id, // Oracle SafeUser uses 'id', not '_id'
      email: user.email,
      role: user.role,
    };

    const access_token = this.jwtService.sign(payload);
    Logger.log(`User logged in: ${user.email}`);
    return { access_token };
  }
}
