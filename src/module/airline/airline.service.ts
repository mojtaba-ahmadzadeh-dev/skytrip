import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, QueryFailedError, Repository } from 'typeorm';

import { Airline } from './entities/airline.entity.js';
import {
  AirlineQueryDto,
  CreateAirlineDto,
  UpdateAirlineDto,
} from './dto/airline.dto.js';
import { AirlineMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class AirlineService {
  constructor(
    @InjectRepository(Airline)
    private readonly airlineRepository: Repository<Airline>,
  ) {}

  async create(createAirlineDto: CreateAirlineDto) {
    const { iataCode, icaoCode } = createAirlineDto;

    const existingIata = await this.airlineRepository.findOne({
      where: { iataCode },
      withDeleted: true,
    });

    if (existingIata) {
      throw new ConflictException(AirlineMessages.IATA_CODE_ALREADY_EXISTS);
    }

    if (icaoCode) {
      const existingIcao = await this.airlineRepository.findOne({
        where: { icaoCode },
        withDeleted: true,
      });

      if (existingIcao) {
        throw new ConflictException(AirlineMessages.ICAO_CODE_ALREADY_EXISTS);
      }
    }

    try {
      const airline = this.airlineRepository.create({
        ...createAirlineDto,
        persianName: createAirlineDto.persianName ?? null,
        icaoCode: createAirlineDto.icaoCode ?? null,
        logo: createAirlineDto.logo ?? null,
        website: createAirlineDto.website ?? null,
      });

      const savedAirline = await this.airlineRepository.save(airline);

      return {
        message: AirlineMessages.CREATED_SUCCESSFULLY,
        data: savedAirline,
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
              AirlineMessages.IATA_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('icao')) {
            throw new ConflictException(
              AirlineMessages.ICAO_CODE_ALREADY_EXISTS,
            );
          }

          throw new ConflictException('Airline unique field already exists.');
        }
      }

      throw new InternalServerErrorException(AirlineMessages.CREATION_FAILED);
    }
  }
  async findAll(query: AirlineQueryDto) {
    const { page, limit, search, country, countryCode, isActive, sort } = query;

    const queryBuilder = this.airlineRepository
      .createQueryBuilder('airline')
      .orderBy('airline.id', sort)
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('airline.name ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('airline.persianName ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('airline.iataCode ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('airline.icaoCode ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    if (country) {
      queryBuilder.andWhere('airline.country ILIKE :country', {
        country: `%${country}%`,
      });
    }

    if (countryCode) {
      queryBuilder.andWhere('airline.countryCode = :countryCode', {
        countryCode,
      });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('airline.isActive = :isActive', {
        isActive,
      });
    }

    const [airlines, total] = await queryBuilder.getManyAndCount();

    return {
      data: airlines,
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
    const airline = await this.airlineRepository.findOne({
      where: { id },
    });

    if (!airline) {
      throw new NotFoundException(AirlineMessages.AIRLINE_NOT_FOUND);
    }

    return airline;
  }
  async update(id: number, updateAirlineDto: UpdateAirlineDto) {
    const airline = await this.airlineRepository.findOne({
      where: { id },
    });

    if (!airline) {
      throw new NotFoundException(AirlineMessages.AIRLINE_NOT_FOUND);
    }

    const { iataCode, icaoCode } = updateAirlineDto;

    if (iataCode !== undefined && iataCode !== airline.iataCode) {
      const existingIata = await this.airlineRepository.findOne({
        where: {
          iataCode,
          id: Not(id),
        },
        withDeleted: true,
      });

      if (existingIata) {
        throw new ConflictException(AirlineMessages.IATA_CODE_ALREADY_EXISTS);
      }
    }

    if (
      icaoCode !== undefined &&
      icaoCode !== null &&
      icaoCode !== airline.icaoCode
    ) {
      const existingIcao = await this.airlineRepository.findOne({
        where: {
          icaoCode,
          id: Not(id),
        },
        withDeleted: true,
      });

      if (existingIcao) {
        throw new ConflictException(AirlineMessages.ICAO_CODE_ALREADY_EXISTS);
      }
    }

    try {
      this.airlineRepository.merge(airline, updateAirlineDto);

      const updatedAirline = await this.airlineRepository.save(airline);

      return {
        message: AirlineMessages.UPDATED_SUCCESSFULLY,
        data: updatedAirline,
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
              AirlineMessages.IATA_CODE_ALREADY_EXISTS,
            );
          }

          if (driverError.constraint?.includes('icao')) {
            throw new ConflictException(
              AirlineMessages.ICAO_CODE_ALREADY_EXISTS,
            );
          }

          throw new ConflictException('Airline unique field already exists.');
        }
      }

      throw new InternalServerErrorException(AirlineMessages.UPDATE_FAILED);
    }
  }
  async remove(id: number) {
    const airline = await this.airlineRepository.findOne({
      where: { id },
    });

    if (!airline) {
      throw new NotFoundException(AirlineMessages.AIRLINE_NOT_FOUND);
    }

    await this.airlineRepository.softRemove(airline);

    return {
      message: AirlineMessages.AIRLINE_DELETED_SUCCESSFULLY,
    };
  }
  async restore(id: number) {
    const airline = await this.airlineRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!airline) {
      throw new NotFoundException(AirlineMessages.AIRLINE_NOT_FOUND);
    }

    if (!airline.deletedAt) {
      throw new ConflictException(AirlineMessages.AIRLINE_ALREADY_ACTIVE);
    }

    try {
      await this.airlineRepository.restore(id);

      return {
        message: AirlineMessages.AIRLINE_RESTORED_SUCCESSFULLY,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (driverError.code === '23505') {
          throw new ConflictException('Airline unique code already exists.');
        }
      }

      throw new InternalServerErrorException(
        AirlineMessages.AIRLINE_RESTORE_FAILED,
      );
    }
  }
}
