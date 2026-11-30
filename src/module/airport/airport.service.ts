import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Not, QueryFailedError, Repository } from 'typeorm';

import { Airport } from './entities/airport.entity.js';
import { City } from '../city/entities/city.entity.js';
import {
  AirportQueryDto,
  CreateAirportDto,
  UpdateAirportDto,
} from './dto/airport.dto.js';
import { AirportMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class AirportService {
  constructor(
    @InjectRepository(Airport)
    private readonly airportRepository: Repository<Airport>,
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
  ) {}

  async create(dto: CreateAirportDto) {
    const { name, iataCode, icaoCode, address, cityId } = dto;

    const city = await this.cityRepository.findOne({
      where: {
        id: cityId,
        isActive: true,
      },
    });

    if (!city) {
      throw new NotFoundException(AirportMessages.CITY_NOT_FOUND_OR_INACTIVE);
    }

    const existingIata = await this.airportRepository.findOne({
      where: { iataCode },
    });

    if (existingIata) {
      throw new ConflictException(AirportMessages.IATA_CODE_ALREADY_EXISTS);
    }

    if (icaoCode) {
      const existingIcao = await this.airportRepository.findOne({
        where: { icaoCode },
      });

      if (existingIcao) {
        throw new ConflictException(AirportMessages.ICAO_CODE_ALREADY_EXISTS);
      }
    }

    const airport = this.airportRepository.create({
      name,
      iataCode,
      icaoCode: icaoCode || null,
      address: address || null,
      cityId,
    });

    try {
      await this.airportRepository.save(airport);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException(
          AirportMessages.IATA_OR_ICAO_ALREADY_EXISTS,
        );
      }

      throw error;
    }

    return await this.airportRepository.findOne({
      where: { id: airport.id },
      relations: {
        city: true,
      },
    });
  }
  async findAll(dto: AirportQueryDto) {
    const {
      page = 1,
      limit = 20,
      search,
      cityId,
      isActive,
      sort = 'DESC',
    } = dto;

    const skip = (page - 1) * limit;

    const queryBuilder = this.airportRepository
      .createQueryBuilder('airport')
      .leftJoinAndSelect('airport.city', 'city');

    // Search by airport name, IATA, ICAO or city name
    if (search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('airport.name ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('airport.iataCode ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('airport.icaoCode ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('city.name ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    // Filter by city
    if (cityId !== undefined) {
      queryBuilder.andWhere('airport.cityId = :cityId', {
        cityId,
      });
    }

    // Filter by active status
    if (isActive !== undefined) {
      queryBuilder.andWhere('airport.isActive = :isActive', {
        isActive,
      });
    }

    // Pagination and sorting
    const [airports, total] = await queryBuilder
      .orderBy('airport.id', sort)
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: airports,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findOne(id: number) {
    const airport = await this.airportRepository.findOne({
      where: { id },
      relations: {
        city: true,
      },
    });

    if (!airport) {
      throw new NotFoundException(AirportMessages.AIRPORT_NOT_FOUND);
    }

    return airport;
  }
  async update(id: number, dto: UpdateAirportDto) {
    const airport = await this.airportRepository.findOne({
      where: { id },
    });

    if (!airport) {
      throw new NotFoundException(AirportMessages.AIRPORT_NOT_FOUND);
    }

    if (Object.keys(dto).length === 0) {
      throw new ConflictException(AirportMessages.NO_AIRPORT_CHANGES);
    }

    // بررسی وجود و فعال بودن شهر جدید
    if (dto.cityId !== undefined) {
      const city = await this.cityRepository.findOne({
        where: {
          id: dto.cityId,
          isActive: true,
        },
      });

      if (!city) {
        throw new NotFoundException(AirportMessages.CITY_NOT_FOUND_OR_INACTIVE);
      }
    }

    // بررسی تکراری نبودن کد IATA
    if (dto.iataCode !== undefined) {
      const existingIata = await this.airportRepository.findOne({
        where: {
          iataCode: dto.iataCode,
          id: Not(id),
        },
      });

      if (existingIata) {
        throw new ConflictException('This IATA code is already registered');
      }
    }

    // بررسی تکراری نبودن کد ICAO
    if (dto.icaoCode !== undefined && dto.icaoCode !== null) {
      const existingIcao = await this.airportRepository.findOne({
        where: {
          icaoCode: dto.icaoCode,
          id: Not(id),
        },
      });

      if (existingIcao) {
        throw new ConflictException('This ICAO code is already registered');
      }
    }

    // اعمال تغییرات
    Object.assign(airport, dto);

    try {
      await this.airportRepository.save(airport);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException('IATA or ICAO code already exists');
      }

      throw error;
    }

    // بازگرداندن اطلاعات به همراه شهر
    return await this.airportRepository.findOne({
      where: { id },
      relations: {
        city: true,
      },
    });
  }
  async remove(id: number) {
    const airport = await this.airportRepository.findOne({
      where: { id },
    });

    if (!airport) {
      throw new NotFoundException(AirportMessages.AIRPORT_NOT_FOUND);
    }

    await this.airportRepository.softDelete(id);

    return {
      message: AirportMessages.AIRPORT_DELETED,
    };
  }
  async restore(id: number) {
    const airport = await this.airportRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!airport) {
      throw new NotFoundException(AirportMessages.AIRPORT_NOT_FOUND);
    }

    if (!airport.deletedAt) {
      throw new ConflictException(AirportMessages.AIRPORT_ALREADY_ACTIVE);
    }

    try {
      await this.airportRepository.restore(id);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as any).driverError?.code === '23505'
      ) {
        throw new ConflictException(
          AirportMessages.IATA_OR_ICAO_ALREADY_EXISTS,
        );
      }

      throw error;
    }

    const restoredAirport = await this.airportRepository.findOne({
      where: { id },
      relations: {
        city: true,
      },
    });

    return {
      message: AirportMessages.AIRPORT_RESTORED,
      data: restoredAirport,
    };
  }
}
