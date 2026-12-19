import { Global, Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvService } from './env.service';
import { validateEnv } from './env.validation';

/**
 * Loads .env, validates it before anything else starts and provides
 * EnvService everywhere. Invalid settings stop the app with a list of
 * every problem; questionable ones are logged as warnings.
 */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (raw) => {
        const { env, warnings } = validateEnv(raw);
        const log = new Logger('Env');
        for (const w of warnings) log.warn(w);
        return env;
      },
    }),
  ],
  providers: [EnvService],
  exports: [EnvService],
})
export class EnvModule {}
