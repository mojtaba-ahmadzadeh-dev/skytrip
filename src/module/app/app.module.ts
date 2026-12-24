import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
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
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV ?? 'development'}`,
    }),
    TypeOrmModule.forRootAsync({
      useClass: TypeOrmDbConfig,
    }),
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
    ChatModule
  ],
})
export class AppModule {}
