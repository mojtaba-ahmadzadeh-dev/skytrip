import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FlightFareService } from './flight-fare.service.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import {
  CreateFlightFareDto,
  FlightFareQueryDto,
  UpdateCancellationRulesDto,
  UpdateFlightFareDto,
} from './dto/flight-fare.dto.js';

@ApiTags('Flight-Fare')
@Controller('flight-fare')
export class FlightFareController {
  constructor(private readonly flightFareService: FlightFareService) {}

  @Post('create')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.CREATE_FLIGHT_FARE)
  async create(@Body() dto: CreateFlightFareDto) {
    return this.flightFareService.create(dto);
  }

  // Get all flight fares
  @Get('list')
  async findAll(@Query() query: FlightFareQueryDto) {
    return this.flightFareService.findAll(query);
  }

  // Get deleted flight fares
  @Get('deleted')
  @Permissions(PermissionsList.FIND_DELETED_FLIGHT_FARES)
  async findDeleted(@Query() query: FlightFareQueryDto) {
    return this.flightFareService.findDeleted(query);
  }

  // Toggle flight fare status
  @Get('status/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.CHANGE_FLIGHT_FARE_STATUS)
  async toggleStatus(@Param('id', ParseIntPipe) id: number) {
    return this.flightFareService.toggleStatus(id);
  }

  // Update flight fare
  @Patch('update/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.UPDATE_FLIGHT_FARE)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFlightFareDto,
  ) {
    return this.flightFareService.update(id, dto);
  }

  // Remove flight fare
  @Delete('remove/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.REMOVE_FLIGHT_FARE)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.flightFareService.remove(id);
  }

  // Restore deleted flight fare
  @Patch('restore/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.RESTORE_FLIGHT_FARE)
  async restore(@Param('id', ParseIntPipe) id: number) {
    return this.flightFareService.restore(id);
  }

  // Get flight fares by flight ID
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) flightId: number) {
    return this.flightFareService.findOne(flightId);
  }

  @Get('flight/:flightId')
  async findByFlight(@Param('flightId', ParseIntPipe) flightId: number) {
    return this.flightFareService.findOne(flightId);
  }

  @Patch(':id/cancellation-rules')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.MANAGE_FLIGHT_FARE_CANCELLATION_RULES)
  async updateCancellationRules(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCancellationRulesDto,
  ) {
    return this.flightFareService.updateCancellationRules(id, dto);
  }
}
