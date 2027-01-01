import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';

import { TypeOrmDbConfig } from '../../config/typeorm.config.js';

import { AuthModule } from '../auth/auth.module.js';
import { UserModule } from '../user/user.module.js';
import { RBACModule } from '../RBAC/rbac.module.js';
import { PassengerModule } from '../passenger/passenger.module.js';
import { CityModule } from '../city/city.module.js';
import { AirportModule } from '../airport/airport.module.js';
import { AirlineModule } from '../airline/airline.module.js';
import { AircraftModule } from '../aircraft/aircraft.module.js';
import { FlightModule } from '../flight/flight.module.js';
import { BookingModule } from '../booking/booking.module.js';
import { FlightFareModule } from '../flight-fare/flight-fare.module.js';
import { PaymentModule } from '../payment/payment.module.js';
import { FlightTicketModule } from '../flight-ticket/flight-ticket.module.js';
import { FlightSearchModule } from '../flight-search/flight-search.module.js';
import { TicketCancellationModule } from '../ticket-cancellation/ticket-cancellation.module.js';
import { WalletModule } from '../wallet/wallet.module.js';
import { WithdrawalModule } from '../withdraw/withdraw.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { TicketsModule } from '../tickets/tickets.module.js';
import { ChatModule } from '../chat/chat.module.js';

@Module({
  imports: [
    // Environment configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV ?? 'development'}`,
    }),

    // PostgreSQL connection
    TypeOrmModule.forRootAsync({
      useClass: TypeOrmDbConfig,
    }),

    // Redis connection for BullMQ
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const password = configService.get<string>('REDIS_PASSWORD');

        return {
          connection: {
            host: configService.get<string>('REDIS_HOST', '127.0.0.1'),
            port: Number(configService.get<string>('REDIS_PORT', '6379')),
            ...(password ? { password } : {}),
            maxRetriesPerRequest: null,
          },
        };
      },
    }),

    // Application modules
    AuthModule,
    UserModule,
    RBACModule,
    PassengerModule,
    CityModule,
    AirportModule,
    AirlineModule,
    AircraftModule,
    FlightModule,
    FlightFareModule,
    BookingModule,
    PaymentModule,
    FlightTicketModule,
    FlightSearchModule,
    TicketCancellationModule,
    WalletModule,
    WithdrawalModule,
    NotificationModule,
    TicketsModule,
    ChatModule,
  ],
})
export class AppModule {}
