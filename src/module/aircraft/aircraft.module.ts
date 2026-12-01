import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Aircraft } from './entities/aircraft.entity.js';
import { AircraftController } from './aircraft.controller.js';
import { AircraftService } from './aircraft.service.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Aircraft]), UserModule],
  controllers: [AircraftController],
  providers: [AircraftService, JwtService],
  exports: [AircraftService],
})
export class AircraftModule {}