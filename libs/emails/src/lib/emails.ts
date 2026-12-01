import ejs from 'ejs';
import fs from 'fs';
import nodemailer from 'nodemailer';
import pRetry from 'p-retry';
import path from 'path';

interface IEmailData {
  user: {
    name: string;
    email: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

const templatesDir =
  [
    path.join(__dirname, 'templates'),
    path.join(process.cwd(), 'libs/emails/src/lib/templates'),
  ].find((dir) => fs.existsSync(dir)) ?? path.join(__dirname, 'templates');

export class SendEmail {
  private readonly data: IEmailData;

  constructor(data: IEmailData) {
    this.data = data;
  }

  private transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    secure: true,
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  send = async (template: string, subject: string) => {
    try {
      await pRetry(
        async () => {
          await this.transporter.sendMail({
            from: `Jsdev Robin <${process.env.EMAIL_FROM}>`,
            to: this.data.user.email,
            subject: subject,
            html: await ejs.renderFile(
              path.join(templatesDir, `${template}.ejs`),
              { data: { ...this.data }, subject },
            ),
          });
        },
        { retries: 3 },
      );
    } catch (error) {
      console.error(`Failed to send "${template}" email:`, error);
      throw new Error('Failed to send email. Please try again later.', {
        cause: error,
      });
    }
  };

  public async verifyEmail(): Promise<void> {
    await this.send('verifyEmail', 'Email verify');
  }

  public async forgotPassword(): Promise<void> {
    await this.send('forgotPassword', 'Forgot password request');
  }

  public async emailChangeRequest(): Promise<void> {
    await this.send('emailChangeRequest', 'Email Address Change Notification');
  }

  public async emailChangeAlert(): Promise<void> {
    await this.send('emailChangeAlert', 'Email Change Alert');
  }
}
