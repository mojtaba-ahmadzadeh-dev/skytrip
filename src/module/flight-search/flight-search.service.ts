import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Flight } from '../flight/entities/flight.entity.js';
import { FlightStatus } from '../flight/enums/flight-status.enum.js';
import { FlightFareClass } from '../flight-fare/enums/flight-fare.enum.js';
import { FlightSearchQueryDto } from './dto/flight-search-query.dto.js';
import { FlightSearchSort } from './enums/flight-search-sort.enum.js';
import { FlightSearchMessages } from '../../common/enums/message.enum.js';

@Injectable()
export class FlightSearchService {
  constructor(
    @InjectRepository(Flight)
    private readonly flightRepository: Repository<Flight>,
  ) {}

  async search(query: FlightSearchQueryDto) {
    const {
      originAirportId,
      destinationAirportId,
      departureDate,
      adults = 1,
      children = 0,
      infants = 0,
      fareClass,
      airlineId,
      minPrice,
      maxPrice,
      sort,
    } = query;

    if (originAirportId === destinationAirportId) {
      throw new BadRequestException(
        FlightSearchMessages.ORIGIN_DESTINATION_MUST_BE_DIFFERENT,
      );
    }

    const totalPassengers = adults + children + infants;

    if (infants > adults) {
      throw new BadRequestException(
        FlightSearchMessages.INFANTS_CANNOT_EXCEED_ADULTS,
      );
    }

    if (totalPassengers > 9) {
      throw new BadRequestException(
        FlightSearchMessages.MAXIMUM_PASSENGERS_EXCEEDED,
      );
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(
        FlightSearchMessages.MIN_PRICE_CANNOT_EXCEED_MAX_PRICE,
      );
    }

    const startDate = new Date(`${departureDate}T00:00:00.000Z`);

    if (Number.isNaN(startDate.getTime())) {
      throw new BadRequestException(
        FlightSearchMessages.INVALID_DEPARTURE_DATE,
      );
    }

    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 1);

    const now = new Date();

    if (endDate <= now) {
      throw new BadRequestException(
        FlightSearchMessages.DEPARTURE_DATE_MUST_BE_IN_FUTURE,
      );
    }

    const queryBuilder = this.flightRepository
      .createQueryBuilder('flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .innerJoinAndSelect(
        'flight.fares',
        'fare',
        'fare.isActive = :fareActive',
        { fareActive: true },
      )
      .where('flight.originAirportId = :originAirportId', {
        originAirportId,
      })
      .andWhere('flight.destinationAirportId = :destinationAirportId', {
        destinationAirportId,
      })
      .andWhere('flight.departureAt >= :startDate', {
        startDate,
      })
      .andWhere('flight.departureAt < :endDate', {
        endDate,
      })
      .andWhere('flight.departureAt > :now', {
        now,
      })
      .andWhere('flight.isActive = :flightActive', {
        flightActive: true,
      })
      .andWhere('flight.status IN (:...statuses)', {
        statuses: [FlightStatus.SCHEDULED, FlightStatus.DELAYED],
      });

    if (fareClass) {
      queryBuilder.andWhere('fare.fareClass = :fareClass', {
        fareClass,
      });
    }

    if (airlineId) {
      queryBuilder.andWhere('flight.airlineId = :airlineId', {
        airlineId,
      });
    }

    if (minPrice !== undefined) {
      queryBuilder.andWhere('CAST(fare.price AS DECIMAL) >= :minPrice', {
        minPrice,
      });
    }

    if (maxPrice !== undefined) {
      queryBuilder.andWhere('CAST(fare.price AS DECIMAL) <= :maxPrice', {
        maxPrice,
      });
    }

    switch (sort) {
      case FlightSearchSort.CHEAPEST:
        queryBuilder.orderBy('CAST(fare.price AS DECIMAL)', 'ASC');
        break;

      case FlightSearchSort.MOST_EXPENSIVE:
        queryBuilder.orderBy('CAST(fare.price AS DECIMAL)', 'DESC');
        break;

      case FlightSearchSort.EARLIEST:
      default:
        queryBuilder.orderBy('flight.departureAt', 'ASC');
        break;
    }

    const [flights, total] = await queryBuilder
      .addOrderBy('flight.id', 'ASC')
      .getManyAndCount();

    return {
      data: flights,
      meta: {
        total,
        passengers: {
          adults,
          children,
          infants,
          total: totalPassengers,
        },
      },
    };
  }
  async findFlightDetails(flightId: number) {
    const now = new Date();

    const flight = await this.flightRepository
      .createQueryBuilder('flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .innerJoinAndSelect(
        'flight.fares',
        'fare',
        'fare.isActive = :fareActive AND fare.deletedAt IS NULL',
        { fareActive: true },
      )
      .where('flight.id = :flightId', { flightId })
      .andWhere('flight.isActive = :flightActive', {
        flightActive: true,
      })
      .andWhere('flight.departureAt > :now', { now })
      .andWhere('flight.status IN (:...statuses)', {
        statuses: [FlightStatus.SCHEDULED, FlightStatus.DELAYED],
      })
      .getOne();

    if (!flight) {
      throw new NotFoundException(FlightSearchMessages.FLIGHT_NOT_FOUND);
    }

    return {
      data: {
        id: flight.id,
        flightNumber: flight.flightNumber,
        status: flight.status,
        departureAt: flight.departureAt,
        arrivalAt: flight.arrivalAt,
        description: flight.description,
        airline: flight.airline,
        aircraft: flight.aircraft,
        originAirport: flight.originAirport,
        destinationAirport: flight.destinationAirport,
        fares: flight.fares,
      },
    };
  }
}
