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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FlightService } from './flight.service.js';
import {
  CreateFlightDto,
  FlightQueryDto,
  UpdateFlightDto,
} from './dto/flight.dto.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

@ApiTags('Flight')
@ApiBearerAuth('Authorization')
@Controller('flight')
@UseGuards(RbacGuard)
export class FlightController {
  constructor(private readonly flightService: FlightService) {}

  @Post('create')
  @Permissions(PermissionsList.CREATE_FLIGHT)
  async create(@Body() createFlightDto: CreateFlightDto) {
    return this.flightService.create(createFlightDto);
  }

  @Get('list')
  @Permissions(PermissionsList.FIND_FLIGHTS)
  async findAll(@Query() query: FlightQueryDto) {
    return this.flightService.findAll(query);
  }

  @Get(':id')
  @Permissions(PermissionsList.FIND_FLIGHTS)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.flightService.findOne(id);
  }

  @Patch('update/:id')
  @Permissions(PermissionsList.UPDATE_FLIGHT)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateFlightDto: UpdateFlightDto,
  ) {
    return this.flightService.update(id, updateFlightDto);
  }

  @Delete('remove/:id')
  @Permissions(PermissionsList.DELETE_FLIGHT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.flightService.remove(id);
  }

  @Patch('restore/:id')
  @Permissions(PermissionsList.RESTORE_FLIGHT)
  async restore(@Param('id', ParseIntPipe) id: number) {
    return this.flightService.restore(id);
  }
}
