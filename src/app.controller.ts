import { Controller, Get } from '@nestjs/common';
import { Public } from './modules/auth/auth.decorators';
import { isProduction } from './config/env.config';

@Controller()
export class AppController {
  @Public()
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'calfour-api',
      environment: isProduction() ? 'production' : 'development',
      timestamp: new Date().toISOString(),
    };
  }
}
