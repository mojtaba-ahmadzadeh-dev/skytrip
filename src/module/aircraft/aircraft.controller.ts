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

import { AircraftService } from './aircraft.service.js';
import {
  AircraftQueryDto,
  CreateAircraftDto,
  UpdateAircraftDto,
} from './dto/aircraft.dto.js';

import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

@ApiTags('Aircraft')
@ApiBearerAuth('Authorization')
@Controller('aircraft')
export class AircraftController {
  constructor(private readonly aircraftService: AircraftService) {}

  @Post('create')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.CREATE_AIRCRAFT)
  async create(@Body() createAircraftDto: CreateAircraftDto) {
    return this.aircraftService.create(createAircraftDto);
  }

  @Get('list')
  async findAll(@Query() query: AircraftQueryDto) {
    return this.aircraftService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.aircraftService.findOne(id);
  }

  @Patch('update/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.UPDATE_AIRCRAFT)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAircraftDto: UpdateAircraftDto,
  ) {
    return this.aircraftService.update(id, updateAircraftDto);
  }

  @Patch('toggle-status/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.TOGGLE_AIRCRAFT_STATUS)
  async toggleStatus(@Param('id', ParseIntPipe) id: number) {
    return this.aircraftService.toggleStatus(id);
  }

  @Delete('remove/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.REMOVE_AIRCRAFT)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.aircraftService.remove(id);
  }

  @Patch('restore/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.RESTORE_AIRCRAFT)
  async restore(@Param('id', ParseIntPipe) id: number) {
    return this.aircraftService.restore(id);
  }
}
