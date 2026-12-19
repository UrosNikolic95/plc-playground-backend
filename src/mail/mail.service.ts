import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { EnvService } from '../env/env.service';
import { createTransport, Transporter } from 'nodemailer';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Sends email over SMTP. Without SMTP_HOST it only logs each message, so
 * the verification and reset links can be followed in development.
 */
@Injectable()
export class MailService implements OnApplicationBootstrap {
  private readonly log = new Logger(MailService.name);
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(env: EnvService) {
    this.from = env.mailFrom;
    const smtp = env.smtp;
    this.transport = smtp
      ? createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
          auth: smtp.auth ?? undefined,
        })
      : null;
    if (!this.transport)
      this.log.warn(
        'SMTP_HOST is not set: emails are written to this log instead of sent.',
      );
  }

  /** Checks the SMTP connection and login once at startup, so a bad setting shows up in the log immediately. */
  async onApplicationBootstrap() {
    if (!this.transport) return;
    try {
      await this.transport.verify();
      this.log.log('SMTP connection and login OK.');
    } catch (e) {
      this.log.error(
        `SMTP check failed: ${(e as Error).message}. Check SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER and SMTP_PASSWORD.`,
      );
    }
  }

  async send(mail: Mail) {
    if (!this.transport) {
      this.log.log(`Email to ${mail.to}: ${mail.subject}\n${mail.text}`);
      return;
    }
    await this.transport.sendMail({ from: this.from, ...mail });
  }
}
