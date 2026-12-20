import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { preflightEnv } from './env/env.preflight';
import { EnvService } from './env/env.service';

async function bootstrap() {
  preflightEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const env = app.get(EnvService);
  // Behind nginx and Docker every request arrives from a private address (the
  // Docker gateway), so without this all clients share one req.ip and one set
  // of rate limits. Trusting only loopback and private ranges makes req.ip the
  // client address that nginx appends to X-Forwarded-For; earlier entries in
  // that header, which a client can forge, are ignored.
  app.set('trust proxy', 'loopback, linklocal, uniquelocal');
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableCors({ origin: env.corsOrigins });
  await app.listen(env.port);
}
void bootstrap();
