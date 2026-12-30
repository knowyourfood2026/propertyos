import { Controller, Get } from '@nestjs/common';
import { ApiResponse } from '@propertyos/types';

@Controller('health')
export class HealthController {
  @Get()
  check(): ApiResponse<{ status: string; service: string; timestamp: string }> {
    return {
      data: {
        status: 'ok',
        service: 'propertyos-api',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
