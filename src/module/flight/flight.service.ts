import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, QueryFailedError, Repository } from 'typeorm';
import { Flight } from './entities/flight.entity.js';
import { Airline } from '../airline/entities/airline.entity.js';
import { Aircraft } from '../aircraft/entities/aircraft.entity.js';
import { Airport } from '../airport/entities/airport.entity.js';
import {
  CreateFlightDto,
  FlightQueryDto,
  UpdateFlightDto,
} from './dto/flight.dto.js';
import { FlightMessages } from '../../common/enums/message.enum.js';
import { FlightSort } from './enums/flight-sort.enum.js';

@Injectable()
export class FlightService {
  constructor(
    @InjectRepository(Flight)
    private readonly flightRepository: Repository<Flight>,
    @InjectRepository(Airline)
    private readonly airlineRepository: Repository<Airline>,
    @InjectRepository(Aircraft)
    private readonly aircraftRepository: Repository<Aircraft>,
    @InjectRepository(Airport)
    private readonly airportRepository: Repository<Airport>,
  ) {}

  async create(createFlightDto: CreateFlightDto) {
    const {
      flightNumber,
      airlineId,
      aircraftId,
      originAirportId,
      destinationAirportId,
      departureAt,
      arrivalAt,
      description,
    } = createFlightDto;

    // Validate origin and destination
    if (originAirportId === destinationAirportId) {
      throw new BadRequestException(FlightMessages.SAME_AIRPORT);
    }

    // Validate flight time
    if (arrivalAt.getTime() <= departureAt.getTime()) {
      throw new BadRequestException(FlightMessages.INVALID_FLIGHT_TIME);
    }

    // Validate Airline
    const airline = await this.airlineRepository.findOne({
      where: { id: airlineId },
    });

    if (!airline) {
      throw new BadRequestException(FlightMessages.AIRLINE_NOT_FOUND);
    }

    if (!airline.isActive) {
      throw new BadRequestException(FlightMessages.AIRLINE_NOT_ACTIVE);
    }

    // Validate Aircraft
    const aircraft = await this.aircraftRepository.findOne({
      where: { id: aircraftId },
    });

    if (!aircraft) {
      throw new BadRequestException(FlightMessages.AIRCRAFT_NOT_FOUND);
    }

    if (!aircraft.isActive) {
      throw new BadRequestException(FlightMessages.AIRCRAFT_NOT_ACTIVE);
    }

    // Validate Origin Airport
    const originAirport = await this.airportRepository.findOne({
      where: { id: originAirportId },
    });

    if (!originAirport) {
      throw new BadRequestException(FlightMessages.ORIGIN_AIRPORT_NOT_FOUND);
    }

    if (!originAirport.isActive) {
      throw new BadRequestException(FlightMessages.ORIGIN_AIRPORT_NOT_ACTIVE);
    }

    // Validate Destination Airport
    const destinationAirport = await this.airportRepository.findOne({
      where: { id: destinationAirportId },
    });

    if (!destinationAirport) {
      throw new BadRequestException(
        FlightMessages.DESTINATION_AIRPORT_NOT_FOUND,
      );
    }

    if (!destinationAirport.isActive) {
      throw new BadRequestException(
        FlightMessages.DESTINATION_AIRPORT_NOT_ACTIVE,
      );
    }

    // Check duplicate flight
    const existingFlight = await this.flightRepository.findOne({
      where: {
        airlineId,
        flightNumber,
        departureAt,
      },
      withDeleted: true,
    });

    if (existingFlight) {
      throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
    }

    try {
      const flight = this.flightRepository.create({
        flightNumber,
        airlineId,
        aircraftId,
        originAirportId,
        destinationAirportId,
        departureAt,
        arrivalAt,
        description: description ?? null,
      });

      const savedFlight = await this.flightRepository.save(flight);

      return {
        message: FlightMessages.CREATED_SUCCESSFULLY,
        data: savedFlight,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          driverError.code === '23505' &&
          driverError.constraint?.includes('UQ_flight_airline_number_departure')
        ) {
          throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
        }
      }

      throw new InternalServerErrorException(FlightMessages.CREATION_FAILED);
    }
  }
  async findAll(query: FlightQueryDto) {
    const { page = 1, limit = 20, sort = FlightSort.DESC } = query;

    const queryBuilder = this.flightRepository
      .createQueryBuilder('flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport');

    const [flights, total] = await queryBuilder
      .orderBy('flight.departureAt', sort)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      message: 'لیست پروازها با موفقیت دریافت شد.',
      data: flights,
      pagination: {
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
    const flight = await this.flightRepository
      .createQueryBuilder('flight')
      .leftJoinAndSelect('flight.airline', 'airline')
      .leftJoinAndSelect('flight.aircraft', 'aircraft')
      .leftJoinAndSelect('flight.originAirport', 'originAirport')
      .leftJoinAndSelect('flight.destinationAirport', 'destinationAirport')
      .where('flight.id = :id', { id })
      .getOne();

    if (!flight) {
      throw new NotFoundException(FlightMessages.NOT_FOUND);
    }

    return {
      message: FlightMessages.FOUND_SUCCESSFULLY,
      data: flight,
    };
  }
  async update(id: number, updateFlightDto: UpdateFlightDto) {
    const flight = await this.flightRepository.findOne({
      where: { id },
    });

    if (!flight) {
      throw new NotFoundException(FlightMessages.NOT_FOUND);
    }

    const {
      flightNumber,
      airlineId,
      aircraftId,
      originAirportId,
      destinationAirportId,
      departureAt,
      arrivalAt,
      description,
    } = updateFlightDto;

    // Resolve final values
    const finalAirlineId = airlineId ?? flight.airlineId;
    const finalAircraftId = aircraftId ?? flight.aircraftId;
    const finalOriginAirportId = originAirportId ?? flight.originAirportId;
    const finalDestinationAirportId =
      destinationAirportId ?? flight.destinationAirportId;
    const finalDepartureAt = departureAt ?? flight.departureAt;
    const finalArrivalAt = arrivalAt ?? flight.arrivalAt;
    const finalFlightNumber = flightNumber ?? flight.flightNumber;

    // Validate origin and destination
    if (finalOriginAirportId === finalDestinationAirportId) {
      throw new BadRequestException(FlightMessages.SAME_AIRPORT);
    }

    // Validate flight time
    if (finalArrivalAt.getTime() <= finalDepartureAt.getTime()) {
      throw new BadRequestException(FlightMessages.INVALID_FLIGHT_TIME);
    }

    // Validate Airline
    const airline = await this.airlineRepository.findOne({
      where: { id: finalAirlineId },
    });

    if (!airline) {
      throw new BadRequestException(FlightMessages.AIRLINE_NOT_FOUND);
    }

    if (!airline.isActive) {
      throw new BadRequestException(FlightMessages.AIRLINE_NOT_ACTIVE);
    }

    // Validate Aircraft
    const aircraft = await this.aircraftRepository.findOne({
      where: { id: finalAircraftId },
    });

    if (!aircraft) {
      throw new BadRequestException(FlightMessages.AIRCRAFT_NOT_FOUND);
    }

    if (!aircraft.isActive) {
      throw new BadRequestException(FlightMessages.AIRCRAFT_NOT_ACTIVE);
    }

    // Validate Origin Airport
    const originAirport = await this.airportRepository.findOne({
      where: { id: finalOriginAirportId },
    });

    if (!originAirport) {
      throw new BadRequestException(FlightMessages.ORIGIN_AIRPORT_NOT_FOUND);
    }

    if (!originAirport.isActive) {
      throw new BadRequestException(FlightMessages.ORIGIN_AIRPORT_NOT_ACTIVE);
    }

    // Validate Destination Airport
    const destinationAirport = await this.airportRepository.findOne({
      where: { id: finalDestinationAirportId },
    });

    if (!destinationAirport) {
      throw new BadRequestException(
        FlightMessages.DESTINATION_AIRPORT_NOT_FOUND,
      );
    }

    if (!destinationAirport.isActive) {
      throw new BadRequestException(
        FlightMessages.DESTINATION_AIRPORT_NOT_ACTIVE,
      );
    }

    // Check duplicate flight
    const existingFlight = await this.flightRepository.findOne({
      where: {
        airlineId: finalAirlineId,
        flightNumber: finalFlightNumber,
        departureAt: finalDepartureAt,
        id: Not(id),
      },
      withDeleted: true,
    });

    if (existingFlight) {
      throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
    }

    try {
      Object.assign(flight, {
        flightNumber: finalFlightNumber,
        airlineId: finalAirlineId,
        aircraftId: finalAircraftId,
        originAirportId: finalOriginAirportId,
        destinationAirportId: finalDestinationAirportId,
        departureAt: finalDepartureAt,
        arrivalAt: finalArrivalAt,
        ...(description !== undefined && { description }),
      });

      const updatedFlight = await this.flightRepository.save(flight);

      return {
        message: FlightMessages.UPDATED_SUCCESSFULLY,
        data: updatedFlight,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          driverError.code === '23505' &&
          driverError.constraint?.includes('UQ_flight_airline_number_departure')
        ) {
          throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
        }
      }

      throw new InternalServerErrorException(FlightMessages.UPDATE_FAILED);
    }
  }
  async remove(id: number) {
    const flight = await this.flightRepository.findOne({
      where: { id },
    });

    if (!flight) {
      throw new NotFoundException(FlightMessages.NOT_FOUND);
    }

    await this.flightRepository.softDelete(id);

    return {
      message: FlightMessages.DELETED_SUCCESSFULLY,
    };
  }
  async restore(id: number) {
    const flight = await this.flightRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!flight) {
      throw new NotFoundException(FlightMessages.NOT_FOUND);
    }

    if (!flight.deletedAt) {
      throw new BadRequestException(FlightMessages.NOT_DELETED);
    }

    // Check duplicate flight
    const existingFlight = await this.flightRepository.findOne({
      where: {
        airlineId: flight.airlineId,
        flightNumber: flight.flightNumber,
        departureAt: flight.departureAt,
        id: Not(id),
      },
      withDeleted: true,
    });

    if (existingFlight) {
      throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
    }

    try {
      await this.flightRepository.restore(id);

      const restoredFlight = await this.flightRepository.findOne({
        where: { id },
        relations: {
          airline: true,
          aircraft: true,
          originAirport: true,
          destinationAirport: true,
        },
      });

      return {
        message: FlightMessages.RESTORED_SUCCESSFULLY,
        data: restoredFlight,
      };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          driverError.code === '23505' &&
          driverError.constraint?.includes('UQ_flight_airline_number_departure')
        ) {
          throw new ConflictException(FlightMessages.FLIGHT_ALREADY_EXISTS);
        }
      }

      throw new InternalServerErrorException(FlightMessages.RESTORE_FAILED);
    }
  }
}
