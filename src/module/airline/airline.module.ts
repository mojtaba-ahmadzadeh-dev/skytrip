import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Airline } from "./entities/airline.entity.js";
import { AirlineService } from "./airline.service.js";
import { AirlineController } from "./airline.controller.js";
import { JwtService } from "@nestjs/jwt";
import { UserModule } from "../user/user.module.js";

@Module({
  imports: [TypeOrmModule.forFeature([Airline]), UserModule],
  controllers: [AirlineController],
  providers: [AirlineService, JwtService],
  exports: [AirlineService],
})
export class AirlineModule {}