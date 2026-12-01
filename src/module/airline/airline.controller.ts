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
import { AirlineService } from './airline.service.js';
import { Permissions } from '../../common/decorator/permission.decorator.js';
import { PermissionsList } from '../../common/constants/permissions.constants.js';
import {
  AirlineQueryDto,
  CreateAirlineDto,
  UpdateAirlineDto,
} from './dto/airline.dto.js';
import { RbacGuard } from '../RBAC/guard/rbac.guard.js';

@ApiTags('Airline')
@ApiBearerAuth('Authorization')
@Controller('airline')
export class AirlineController {
  constructor(private readonly airlineService: AirlineService) {}

  @Post('create')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.CREATE_AIRLINE)
  async create(@Body() createAirlineDto: CreateAirlineDto) {
    return this.airlineService.create(createAirlineDto);
  }

  @Get('list')
  async findAll(@Query() query: AirlineQueryDto) {
    return this.airlineService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.airlineService.findOne(id);
  }

  @Patch('update/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.UPDATE_AIRLINE)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAirlineDto: UpdateAirlineDto,
  ) {
    return this.airlineService.update(id, updateAirlineDto);
  }

  @Delete('remove/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.REMOVE_AIRLINE)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.airlineService.remove(id);
  }

  @Patch('restore/:id')
  @UseGuards(RbacGuard)
  @Permissions(PermissionsList.RESTORE_AIRLINE)
  async restore(@Param('id', ParseIntPipe) id: number) {
    return this.airlineService.restore(id);
  }
}
