import { NestFactory } from '@nestjs/core';
import { ValidationPipe, BadRequestException } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { rejectUntrustedMutationOrigins } from './request-origin';

async function bootstrap() {
  if (process.env.ENFORCE_HTTPS === 'true') {
    const origin = process.env.APP_ORIGIN || '';
    if (!origin.startsWith('https://') || process.env.COOKIE_SECURE !== 'true') {
      throw new Error(
        'Production HTTPS misconfiguration: ENFORCE_HTTPS=true requires APP_ORIGIN=https://... and COOKIE_SECURE=true',
      );
    }
  }

  const app = await NestFactory.create(AppModule);
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

  app.use(
    helmet({
      frameguard: { action: 'sameorigin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts:
        process.env.ENFORCE_HTTPS === 'true'
          ? { maxAge: 31536000, includeSubDomains: true }
          : false,
    }),
  );

  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());

  const allowedOrigins = [
    process.env.APP_ORIGIN,
    ...(process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
  ].map((origin) => origin?.trim() ?? '').filter(Boolean);
  app.use(rejectUntrustedMutationOrigins(allowedOrigins));
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const fieldErrors: Record<string, string[]> = {};
        const collect = (errs: typeof errors, prefix = '') => {
          for (const err of errs) {
            const path = prefix ? `${prefix}.${err.property}` : err.property;
            if (err.constraints) {
              fieldErrors[path] = Object.values(err.constraints);
            }
            if (err.children && err.children.length > 0) {
              collect(err.children, path);
            }
          }
        };
        collect(errors);
        return new BadRequestException({
          message: 'Validation failed',
          errors: fieldErrors,
        });
      },
    }),
  );

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`Pidan POS API listening on http://localhost:${port}/api/v1`);
}
bootstrap();
