import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { preflightEnv } from './env/env.preflight';
import { EnvService } from './env/env.service';

async function bootstrap() {
  preflightEnv();
  const app = await NestFactory.create(AppModule);
  const env = app.get(EnvService);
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
