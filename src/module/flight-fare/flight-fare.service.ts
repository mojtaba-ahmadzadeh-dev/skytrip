import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FlightFare } from './entities/flight-fare.entity.js';
import { Flight } from '../flight/entities/flight.entity.js';
import {
  CreateFlightFareDto,
  FlightFareQueryDto,
  UpdateCancellationRulesDto,
  UpdateFlightFareDto,
} from './dto/flight-fare.dto.js';
import { FlightFareMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class FlightFareService {
  constructor(
    @InjectRepository(FlightFare)
    private readonly flightFareRepository: Repository<FlightFare>,
    @InjectRepository(Flight)
    private readonly flightRepository: Repository<Flight>,
  ) {}

  async create(dto: CreateFlightFareDto) {
    const {
      flightId,
      price,
      currency,
      baggageAllowanceKg,
      cabinBaggageAllowanceKg,
      fareName,
      fareClass,
      isRefundable,
      refundPolicy,
      isChangeable,
      changePolicy,
    } = dto;

    // Validate flight
    const flight = await this.flightRepository.findOne({
      where: {
        id: flightId,
        isActive: true,
      },
    });

    if (!flight) {
      throw new NotFoundException(
        FlightFareMessages.FLIGHT_FARE_FLIGHT_NOT_FOUND,
      );
    }

    // Validate price
    const ticketPrice = Number(price);

    if (!Number.isFinite(ticketPrice) || ticketPrice <= 0) {
      throw new BadRequestException(
        FlightFareMessages.INVALID_FLIGHT_FARE_PRICE,
      );
    }

    // Create fare
    const flightFare = this.flightFareRepository.create({
      flightId,
      fareName: fareName ?? null,
      fareClass,
      price,
      currency: currency?.toUpperCase() ?? 'IRR',
      baggageAllowanceKg: baggageAllowanceKg ?? 20,
      cabinBaggageAllowanceKg: cabinBaggageAllowanceKg ?? 5,
      isRefundable: isRefundable ?? false,
      refundPolicy: refundPolicy ?? null,
      isChangeable: isChangeable ?? false,
      changePolicy: changePolicy ?? null,
      isActive: true,
    });

    await this.flightFareRepository.save(flightFare);

    return {
      message: FlightFareMessages.FLIGHT_FARE_CREATED,
      data: flightFare,
    };
  }
  async findAll(query: FlightFareQueryDto) {
    const {
      page = 1,
      limit = 20,
      flightId,
      fareClass,
      isActive,
      search,
      sort = 'DESC',
    } = query;

    const currentPage = Math.max(1, Number(page) || 1);
    const currentLimit = Math.min(100, Math.max(1, Number(limit) || 20));

    const queryBuilder = this.flightFareRepository
      .createQueryBuilder('fare')
      .leftJoinAndSelect('fare.flight', 'flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport');

    if (flightId !== undefined) {
      queryBuilder.andWhere('fare.flightId = :flightId', {
        flightId: Number(flightId),
      });
    }

    if (fareClass) {
      queryBuilder.andWhere('fare.fareClass = :fareClass', {
        fareClass,
      });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('fare.isActive = :isActive', {
        isActive,
      });
    }

    if (search?.trim()) {
      queryBuilder.andWhere(
        `(
        fare.fareName ILIKE :search
        OR fare.currency ILIKE :search
        OR fare.fare_class::text ILIKE :search
        OR CAST(fare.id AS TEXT) ILIKE :search
      )`,
        { search: `%${search.trim()}%` },
      );
    }

    queryBuilder
      .orderBy('fare.id', sort === 'ASC' ? 'ASC' : 'DESC')
      .skip((currentPage - 1) * currentLimit)
      .take(currentLimit);

    const [fares, total] = await queryBuilder.getManyAndCount();

    return {
      message: FlightFareMessages.FLIGHT_FARES_RETRIEVED,
      pagination: {
        total,
        page: currentPage,
        limit: currentLimit,
        totalPages: Math.ceil(total / currentLimit),
      },
      data: fares,
    };
  }
  async findOne(flightId: number) {
    if (!Number.isInteger(flightId) || flightId <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_ID);
    }

    const flight = await this.flightRepository.findOne({
      where: {
        id: flightId,
        isActive: true,
      },
    });

    if (!flight) {
      throw new NotFoundException(
        FlightFareMessages.FLIGHT_NOT_FOUND_OR_INACTIVE,
      );
    }

    const fares = await this.flightFareRepository.find({
      where: {
        flightId,
        isActive: true,
      },
      order: {
        price: 'ASC',
      },
    });

    return {
      message: FlightFareMessages.FLIGHT_FARES_RETRIEVED,
      flightId,
      count: fares.length,
      data: fares,
    };
  }
  async update(id: number, dto: UpdateFlightFareDto) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_FARE_ID);
    }

    const fare = await this.flightFareRepository.findOne({
      where: {
        id,
        isActive: true,
      },
    });

    if (!fare) {
      throw new NotFoundException(FlightFareMessages.FLIGHT_FARE_NOT_FOUND);
    }

    // Validate price
    if (dto.price !== undefined) {
      const price = Number(dto.price);

      if (!Number.isFinite(price) || price <= 0) {
        throw new BadRequestException(
          FlightFareMessages.INVALID_FLIGHT_FARE_PRICE,
        );
      }
    }

    // Validate new flight
    if (dto.flightId !== undefined && dto.flightId !== fare.flightId) {
      const flight = await this.flightRepository.findOne({
        where: {
          id: dto.flightId,
          isActive: true,
        },
      });

      if (!flight) {
        throw new NotFoundException(
          FlightFareMessages.FLIGHT_FARE_FLIGHT_NOT_FOUND,
        );
      }
    }

    // Normalize currency
    if (dto.currency !== undefined) {
      dto.currency = dto.currency.toUpperCase();
    }

    // Update only provided fields
    Object.assign(fare, dto);

    const updatedFare = await this.flightFareRepository.save(fare);

    return {
      message: FlightFareMessages.FLIGHT_FARE_UPDATED,
      data: updatedFare,
    };
  }
  async toggleStatus(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_FARE_ID);
    }

    const fare = await this.flightFareRepository.findOne({
      where: { id },
    });

    if (!fare) {
      throw new NotFoundException(FlightFareMessages.FLIGHT_FARE_NOT_FOUND);
    }

    fare.isActive = !fare.isActive;

    await this.flightFareRepository.save(fare);

    return {
      message: fare.isActive
        ? FlightFareMessages.FLIGHT_FARE_ACTIVATED
        : FlightFareMessages.FLIGHT_FARE_DEACTIVATED,
      data: fare,
    };
  }
  async remove(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_FARE_ID);
    }

    const fare = await this.flightFareRepository.findOne({
      where: { id },
    });

    if (!fare) {
      throw new NotFoundException(FlightFareMessages.FLIGHT_FARE_NOT_FOUND);
    }

    await this.flightFareRepository.softRemove(fare);

    return {
      message: FlightFareMessages.FLIGHT_FARE_DELETED,
      data: {
        id: fare.id,
        deletedAt: fare.deletedAt,
      },
    };
  }
  async restore(id: number) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_FARE_ID);
    }

    const fare = await this.flightFareRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!fare) {
      throw new NotFoundException(FlightFareMessages.FLIGHT_FARE_NOT_FOUND);
    }

    if (!fare.deletedAt) {
      throw new BadRequestException(FlightFareMessages.FLIGHT_FARE_NOT_DELETED);
    }

    await this.flightFareRepository.restore(id);

    const restoredFare = await this.flightFareRepository.findOne({
      where: { id },
    });

    return {
      message: FlightFareMessages.FLIGHT_FARE_RESTORED,
      data: restoredFare,
    };
  }
  async findDeleted(query: FlightFareQueryDto) {
    const {
      page = 1,
      limit = 20,
      flightId,
      fareClass,
      isActive,
      search,
      sort = 'DESC',
    } = query;

    const currentPage = Math.max(1, Number(page) || 1);
    const currentLimit = Math.min(100, Math.max(1, Number(limit) || 20));

    const queryBuilder = this.flightFareRepository
      .createQueryBuilder('fare')
      .withDeleted()
      .leftJoinAndSelect('fare.flight', 'flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .where('fare.deleted_at IS NOT NULL');

    if (flightId !== undefined) {
      queryBuilder.andWhere('fare.flightId = :flightId', {
        flightId: Number(flightId),
      });
    }

    if (fareClass) {
      queryBuilder.andWhere('fare.fareClass = :fareClass', {
        fareClass,
      });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('fare.isActive = :isActive', {
        isActive,
      });
    }

    if (search?.trim()) {
      queryBuilder.andWhere(
        `(
        fare.fareName ILIKE :search
        OR fare.currency ILIKE :search
        OR fare.fare_class::text ILIKE :search
        OR CAST(fare.id AS TEXT) ILIKE :search
      )`,
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    queryBuilder
      .orderBy('fare.deletedAt', sort === 'ASC' ? 'ASC' : 'DESC')
      .skip((currentPage - 1) * currentLimit)
      .take(currentLimit);

    const [fares, total] = await queryBuilder.getManyAndCount();

    return {
      message: FlightFareMessages.DELETED_FLIGHT_FARES_RETRIEVED,
      pagination: {
        total,
        page: currentPage,
        limit: currentLimit,
        totalPages: Math.ceil(total / currentLimit),
      },
      data: fares,
    };
  }
  async findByFlight(flightId: number) {
    if (!Number.isInteger(flightId) || flightId <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_ID);
    }

    const flight = await this.flightRepository.findOne({
      where: {
        id: flightId,
        isActive: true,
      },
    });

    if (!flight) {
      throw new NotFoundException(
        FlightFareMessages.FLIGHT_NOT_FOUND_OR_INACTIVE,
      );
    }

    const fares = await this.flightFareRepository.find({
      where: {
        flightId,
        isActive: true,
      },
      select: {
        id: true,
        flightId: true,
        fareName: true,
        fareClass: true,
        price: true,
        currency: true,
        baggageAllowanceKg: true,
        cabinBaggageAllowanceKg: true,
        isRefundable: true,
        isChangeable: true,
        cancellationRules: true,
      },
      order: {
        price: 'ASC',
      },
    });

    return {
      message: FlightFareMessages.FLIGHT_FARES_RETRIEVED,
      count: fares.length,
      data: fares,
    };
  }
  async updateCancellationRules(id: number, dto: UpdateCancellationRulesDto) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(FlightFareMessages.INVALID_FLIGHT_FARE_ID);
    }

    const fare = await this.flightFareRepository.findOne({
      where: { id },
    });

    if (!fare) {
      throw new NotFoundException(FlightFareMessages.FLIGHT_FARE_NOT_FOUND);
    }

    const rules = dto.cancellationRules;

    const hours = rules.map((rule) => rule.hoursBeforeDeparture);

    if (new Set(hours).size !== hours.length) {
      throw new BadRequestException(
        FlightFareMessages.DUPLICATE_CANCELLATION_RULE_HOURS,
      );
    }

    fare.cancellationRules = [...rules].sort(
      (a, b) => b.hoursBeforeDeparture - a.hoursBeforeDeparture,
    );

    await this.flightFareRepository.save(fare);

    return {
      message: FlightFareMessages.CANCELLATION_RULES_UPDATED,
      data: {
        flightFareId: fare.id,
        cancellationRules: fare.cancellationRules,
      },
    };
  }
}
