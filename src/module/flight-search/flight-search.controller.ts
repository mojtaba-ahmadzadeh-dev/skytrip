import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FlightSearchService } from './flight-search.service.js';
import { FlightSearchQueryDto } from './dto/flight-search-query.dto.js';

@ApiTags('Flight Search')
@Controller('flight-search')
export class FlightSearchController {
  constructor(private readonly flightSearchService: FlightSearchService) {}

  @Get()
  async search(@Query() query: FlightSearchQueryDto) {
    return this.flightSearchService.search(query);
  }
  @Get(':id')
  findFlightDetails(@Param('id', ParseIntPipe) id: number) {
    return this.flightSearchService.findFlightDetails(id);
  }
}
