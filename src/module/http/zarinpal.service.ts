import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

import {
  CreateZarinpalPaymentDto,
  VerifyZarinpalPaymentDto,
  ZarinpalRequestResult,
  ZarinpalResponse,
  ZarinpalVerifyResult,
} from './interface/http.interface.js';

interface ZarinpalConfig {
  merchantId: string;
  requestUrl: string;
  gatewayUrl: string;
  callbackUrl: string;
  verifyUrl: string;
}

@Injectable()
export class ZarinpalService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  //  Get and validate Zarinpal configuration
  private getConfiguration(
    requiredKeys: (keyof ZarinpalConfig)[],
  ): ZarinpalConfig {
    const config: ZarinpalConfig = {
      merchantId:
        this.configService.get<string>('ZARINPAL_MERCHANT_ID')?.trim() ?? '',

      requestUrl:
        this.configService.get<string>('ZARINPAL_REQUEST_URL')?.trim() ?? '',

      gatewayUrl:
        this.configService.get<string>('ZARINPAL_GATEWAY_URL')?.trim() ?? '',

      callbackUrl:
        this.configService.get<string>('ZARINPAL_CALLBACK_URL')?.trim() ?? '',

      verifyUrl:
        this.configService.get<string>('ZARINPAL_VERIFY_URL')?.trim() ?? '',
    };

    const configNames: Record<keyof ZarinpalConfig, string> = {
      merchantId: 'ZARINPAL_MERCHANT_ID',
      requestUrl: 'ZARINPAL_REQUEST_URL',
      gatewayUrl: 'ZARINPAL_GATEWAY_URL',
      callbackUrl: 'ZARINPAL_CALLBACK_URL',
      verifyUrl: 'ZARINPAL_VERIFY_URL',
    };

    const missingConfigs = requiredKeys
      .filter((key) => !config[key])
      .map((key) => configNames[key]);

    if (missingConfigs.length > 0) {
      throw new InternalServerErrorException(
        `Zarinpal configuration is incomplete: ${missingConfigs.join(', ')}`,
      );
    }

    return config;
  }
  //  Create payment request
  async sendRequest(dto: CreateZarinpalPaymentDto) {
    const config = this.getConfiguration([
      'merchantId',
      'requestUrl',
      'gatewayUrl',
      'callbackUrl',
    ]);

    const amount = this.validateAmount(dto.amount);
    const callbackUrl = dto.callbackUrl?.trim() || config.callbackUrl;

    const payload = {
      merchant_id: config.merchantId,
      amount,
      description: dto.description,
      callback_url: callbackUrl,
      metadata: {
        email: dto.user?.email || undefined,
        mobile: dto.user?.mobile || undefined,
      },
    };

    let response: ZarinpalResponse<ZarinpalRequestResult>;

    try {
      const result = await firstValueFrom(
        this.httpService.post<ZarinpalResponse<ZarinpalRequestResult>>(
          config.requestUrl,
          payload,
          {
            timeout: 15000,
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      response = result.data;
    } catch (error) {
      if (error instanceof AxiosError && error.response) {
        const status = error.response.status;
        const gatewayResponse = error.response.data;

        if (status === 422) {
          throw new BadRequestException({
            message: 'Zarinpal rejected the payment request',
            gatewayStatus: status,
            gatewayResponse,
          });
        }

        throw new BadGatewayException({
          message: 'Zarinpal returned an error',
          gatewayStatus: status,
          gatewayResponse,
        });
      }

      if (error instanceof AxiosError && error.code === 'ECONNABORTED') {
        throw new BadGatewayException('Connection to Zarinpal timed out');
      }

      throw new BadGatewayException(
        'Unable to connect to Zarinpal payment gateway',
      );
    }

    const result = response?.data;

    if (!result) {
      throw new BadGatewayException('Invalid response received from Zarinpal');
    }

    if (result.code !== 100 || !result.authority) {
      throw new BadRequestException(
        result.message || 'Zarinpal payment request failed',
      );
    }

    const paymentUrl = `${config.gatewayUrl.replace(/\/+$/, '')}/${result.authority}`;

    return {
      code: result.code,
      authority: result.authority,
      paymentUrl,
    };
  }
  //  Verify payment request
  async verifyRequest(dto: VerifyZarinpalPaymentDto) {
    if (!dto.authority?.trim()) {
      throw new BadRequestException('Authority is required');
    }

    const config = this.getConfiguration(['merchantId', 'verifyUrl']);

    const amount = this.validateAmount(dto.amount);

    const payload = {
      merchant_id: config.merchantId,
      amount,
      authority: dto.authority,
    };

    try {
      const result = await firstValueFrom(
        this.httpService.post<ZarinpalResponse<ZarinpalVerifyResult>>(
          config.verifyUrl,
          payload,
          {
            timeout: 15000,
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const response = result.data;
      const data = response?.data;

      if (!data) {
        throw new BadGatewayException('Invalid response from Zarinpal');
      }

      const isSuccessful = data.code === 100 || data.code === 101;

      return {
        code: data.code,
        refId: data.ref_id ?? null,
        message: data.message ?? null,
        cardPan: data.card_pan ?? null,
        fee: data.fee ?? null,
        feeType: data.fee_type ?? null,
        isSuccessful,
        alreadyVerified: data.code === 101,
      };
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }

      if (error instanceof AxiosError) {
        if (error.code === 'ECONNABORTED') {
          throw new BadGatewayException('Zarinpal verification timed out');
        }

        if (error.response) {
          throw new BadGatewayException(
            `Zarinpal verification returned HTTP ${error.response.status}`,
          );
        }
      }

      throw new BadGatewayException('Unable to verify payment with Zarinpal');
    }
  }  
  // Validate payment amount
  private validateAmount(amount: string): number {
    const parsedAmount = Number(amount);

    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    return parsedAmount;
  }
}
