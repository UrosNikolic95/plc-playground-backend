import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { preflightEnv } from './env/env.preflight';
import { EnvService } from './env/env.service';

/** The built frontend, present in the Docker image (see Dockerfile). */
const PUBLIC_DIR = join(__dirname, '..', 'public');

/**
 * Serves the Angular app from PUBLIC_DIR when it exists: its files, and
 * index.html for any other GET outside /api so client-side routes such as
 * /reset-password work on reload. In development the folder is absent and
 * `ng serve` serves the frontend instead.
 */
function serveFrontend(app: NestExpressApplication) {
  const index = join(PUBLIC_DIR, 'index.html');
  if (!existsSync(index)) return;
  app.useStaticAssets(PUBLIC_DIR, { index: false, maxAge: '1y' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' || /^\/api(\/|$)/.test(req.path)) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(index);
  });
}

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
  serveFrontend(app);
  await app.listen(env.port);
}
void bootstrap();
