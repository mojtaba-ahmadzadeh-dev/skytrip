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

import { AirportService } from './airport.service.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import {
  AirportQueryDto,
  CreateAirportDto,
  UpdateAirportDto,
} from './dto/airport.dto.js';

@Controller('airport')
export class AirportController {
  constructor(private readonly airportService: AirportService) {}

  @Post('create')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.CREATE_AIRPORT)
  create(@Body() dto: CreateAirportDto) {
    return this.airportService.create(dto);
  }

  @Get('list')
  findAll(@Query() dto: AirportQueryDto) {
    return this.airportService.findAll(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.airportService.findOne(id);
  }

  @Patch('update/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.UPDATE_AIRPORT)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAirportDto) {
    return this.airportService.update(id, dto);
  }

  @Delete('remove/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.REMOVE_AIRPORT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.airportService.remove(id);
  }

  @Patch('restore/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.RESTORE_AIRPORT)
  restore(@Param('id', ParseIntPipe) id: number) {
    return this.airportService.restore(id);
  }
}
