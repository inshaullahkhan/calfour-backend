import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { join } from 'path';
import { AppModule } from './app.module';
import {
  getCorsOrigins,
  isProduction,
  validateProductionEnv,
} from './config/env.config';

async function bootstrap() {
  validateProductionEnv();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: isProduction()
      ? ['error', 'warn', 'log']
      : ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  const logger = new Logger('Bootstrap');
  const corsOrigins = getCorsOrigins();

  if (isProduction()) {
    app.set('trust proxy', 1);
    app.disable('x-powered-by');
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads',
    setHeaders: (res) => {
      if (isProduction()) {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }
    },
  });

  app.setGlobalPrefix('calfour');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const port = Number(process.env.PORT || 3000);
  await app.listen(port, '0.0.0.0');

  const publicApiUrl = process.env.PUBLIC_API_URL?.trim() || `http://localhost:${port}`;
  logger.log(`Calfour API running (${isProduction() ? 'production' : 'development'})`);
  logger.log(`Health: ${publicApiUrl.replace(/\/+$/, '')}/calfour/health`);
  logger.log(`API base: ${publicApiUrl.replace(/\/+$/, '')}/calfour`);
}

bootstrap();
