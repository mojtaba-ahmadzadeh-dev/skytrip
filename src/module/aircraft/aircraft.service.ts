import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, QueryFailedError, Repository } from 'typeorm';

import { Aircraft } from './entities/aircraft.entity.js';
import {
  AircraftQueryDto,
  CreateAircraftDto,
  UpdateAircraftDto,
} from './dto/aircraft.dto.js';
import { AircraftMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class AircraftService {
  constructor(
    @InjectRepository(Aircraft)
    private readonly aircraftRepository: Repository<Aircraft>,
  ) {}

  async create(createAircraftDto: CreateAircraftDto) {
    const { iataCode, icaoCode, manufacturer, model } = createAircraftDto;

    const existingIata = await this.aircraftRepository.findOne({
      where: { iataCode },
      withDeleted: true,
    });

    if (existingIata) {
      throw new ConflictException(AircraftMessages.IATA_CODE_ALREADY_EXISTS);
    }

    const existingIcao = await this.aircraftRepository.findOne({
      where: { icaoCode },
      withDeleted: true,
    });

    if (existingIcao) {
      throw new ConflictException(AircraftMessages.ICAO_CODE_ALREADY_EXISTS);
    }

    const existingModel = await this.aircraftRepository.findOne({
      where: { manufacturer, model },
      withDeleted: true,
    });

    if (existingModel) {
      throw new ConflictException(
        AircraftMessages.AIRCRAFT_MODEL_ALREADY_EXISTS,
      );
    }

    try {
      const aircraft = this.aircraftRepository.create({
        ...createAircraftDto,
        capacity: createAircraftDto.capacity ?? null,
        description: createAircraftDto.description ?? null,
      });

      const savedAircraft = await this.aircraftRepository.save(aircraft);

      return {
        message: AircraftMessages.CREATED_SUCCESSFULLY,
        data: savedAircraft,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (driverError.code === '23505') {
          if (driverError.constraint?.includes('iata')) {
            throw new ConflictException(
              AircraftMessages.IATA_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('icao')) {
            throw new ConflictException(
              AircraftMessages.ICAO_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('manufacturer_model')) {
            throw new ConflictException(
              AircraftMessages.AIRCRAFT_MODEL_ALREADY_EXISTS,
            );
          }
        }
      }

      throw new InternalServerErrorException(AircraftMessages.CREATION_FAILED);
    }
  }
  async findAll(query: AircraftQueryDto) {
    const { page, limit, search, manufacturer, aircraftType, isActive, sort } =
      query;

    const queryBuilder = this.aircraftRepository
      .createQueryBuilder('aircraft')
      .orderBy('aircraft.id', sort)
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('aircraft.name ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('aircraft.manufacturer ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('aircraft.model ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('aircraft.iataCode ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('aircraft.icaoCode ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    if (manufacturer) {
      queryBuilder.andWhere('aircraft.manufacturer ILIKE :manufacturer', {
        manufacturer: `%${manufacturer}%`,
      });
    }

    if (aircraftType) {
      queryBuilder.andWhere('aircraft.aircraftType ILIKE :aircraftType', {
        aircraftType: `%${aircraftType}%`,
      });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('aircraft.isActive = :isActive', {
        isActive,
      });
    }

    const [aircrafts, total] = await queryBuilder.getManyAndCount();

    return {
      data: aircrafts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }
  async findOne(id: number) {
    const aircraft = await this.aircraftRepository.findOne({
      where: { id },
    });

    if (!aircraft) {
      throw new NotFoundException(AircraftMessages.NOT_FOUND);
    }

    return {
      data: aircraft,
    };
  }
  async update(id: number, updateAircraftDto: UpdateAircraftDto) {
    const aircraft = await this.aircraftRepository.findOne({
      where: { id },
    });

    if (!aircraft) {
      throw new NotFoundException(AircraftMessages.NOT_FOUND);
    }

    const { iataCode, icaoCode, manufacturer, model } = updateAircraftDto;

    if (iataCode && iataCode !== aircraft.iataCode) {
      const existingIata = await this.aircraftRepository.findOne({
        where: {
          iataCode,
          id: Not(id),
        },
        withDeleted: true,
      });

      if (existingIata) {
        throw new ConflictException(AircraftMessages.IATA_CODE_ALREADY_EXISTS);
      }
    }

    if (icaoCode && icaoCode !== aircraft.icaoCode) {
      const existingIcao = await this.aircraftRepository.findOne({
        where: {
          icaoCode,
          id: Not(id),
        },
        withDeleted: true,
      });

      if (existingIcao) {
        throw new ConflictException(AircraftMessages.ICAO_CODE_ALREADY_EXISTS);
      }
    }

    const nextManufacturer = manufacturer ?? aircraft.manufacturer;
    const nextModel = model ?? aircraft.model;

    if (
      nextManufacturer !== aircraft.manufacturer ||
      nextModel !== aircraft.model
    ) {
      const existingModel = await this.aircraftRepository.findOne({
        where: {
          manufacturer: nextManufacturer,
          model: nextModel,
          id: Not(id),
        },
        withDeleted: true,
      });

      if (existingModel) {
        throw new ConflictException(
          AircraftMessages.AIRCRAFT_MODEL_ALREADY_EXISTS,
        );
      }
    }

    Object.assign(aircraft, updateAircraftDto);

    try {
      const updatedAircraft = await this.aircraftRepository.save(aircraft);

      return {
        message: AircraftMessages.UPDATED_SUCCESSFULLY,
        data: updatedAircraft,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (driverError.code === '23505') {
          if (driverError.constraint?.includes('iata')) {
            throw new ConflictException(
              AircraftMessages.IATA_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('icao')) {
            throw new ConflictException(
              AircraftMessages.ICAO_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('manufacturer_model')) {
            throw new ConflictException(
              AircraftMessages.AIRCRAFT_MODEL_ALREADY_EXISTS,
            );
          }
        }
      }

      throw new InternalServerErrorException(AircraftMessages.UPDATE_FAILED);
    }
  }
  async toggleStatus(id: number) {
    const aircraft = await this.aircraftRepository.findOne({
      where: { id },
    });

    if (!aircraft) {
      throw new NotFoundException(AircraftMessages.NOT_FOUND);
    }

    try {
      aircraft.isActive = !aircraft.isActive;

      const updatedAircraft = await this.aircraftRepository.save(aircraft);

      return {
        message: AircraftMessages.STATUS_UPDATED_SUCCESSFULLY,
        data: updatedAircraft,
      };
    } catch {
      throw new InternalServerErrorException(
        AircraftMessages.STATUS_UPDATE_FAILED,
      );
    }
  }
  async remove(id: number) {
    const aircraft = await this.aircraftRepository.findOne({
      where: { id },
    });

    if (!aircraft) {
      throw new NotFoundException(AircraftMessages.NOT_FOUND);
    }

    try {
      await this.aircraftRepository.softRemove(aircraft);

      return {
        message: AircraftMessages.REMOVED_SUCCESSFULLY,
      };
    } catch {
      throw new InternalServerErrorException(AircraftMessages.REMOVE_FAILED);
    }
  }
  async restore(id: number) {
    const aircraft = await this.aircraftRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!aircraft) {
      throw new NotFoundException(AircraftMessages.NOT_FOUND);
    }

    if (!aircraft.deletedAt) {
      throw new ConflictException(AircraftMessages.NOT_DELETED);
    }

    try {
      await this.aircraftRepository.restore(id);

      const restoredAircraft = await this.aircraftRepository.findOne({
        where: { id },
      });

      return {
        message: AircraftMessages.RESTORED_SUCCESSFULLY,
        data: restoredAircraft,
      };
    } catch {
      throw new InternalServerErrorException(AircraftMessages.RESTORE_FAILED);
    }
  }
}
