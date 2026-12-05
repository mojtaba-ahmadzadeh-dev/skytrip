
import { Module } from '@nestjs/common';
import { HttpModule as NestHttpModule } from '@nestjs/axios';
import { ZarinpalService } from './zarinpal.service.js';

@Module({
  imports: [NestHttpModule],
  providers: [ZarinpalService],
  exports: [ZarinpalService],
})
export class HttpModule {}