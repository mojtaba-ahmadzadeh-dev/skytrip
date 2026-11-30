import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Airport } from './entities/airport.entity.js';
import { AirportController } from './airport.controller.js';
import { AirportService } from './airport.service.js';
import { City } from '../city/entities/city.entity.js';
import { JwtService } from '@nestjs/jwt';
import { UserModule } from '../user/user.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Airport, City]), UserModule],
  controllers: [AirportController],
  providers: [AirportService, JwtService],
})
export class AirportModule {}
