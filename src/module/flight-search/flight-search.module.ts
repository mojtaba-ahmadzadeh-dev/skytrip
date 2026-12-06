import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Flight } from '../flight/entities/flight.entity.js';

import { FlightSearchController } from './flight-search.controller.js';
import { FlightSearchService } from './flight-search.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Flight]),
  ],
  controllers: [FlightSearchController],
  providers: [FlightSearchService],
  exports: [FlightSearchService],
})
export class FlightSearchModule {}