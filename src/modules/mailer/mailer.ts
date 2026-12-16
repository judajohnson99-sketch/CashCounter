export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

/** Development mailer: prints messages to the server log. */
export class ConsoleMailer implements Mailer {
  async send(message: MailMessage): Promise<void> {
    console.info(`[mail] to=${message.to} subject=${JSON.stringify(message.subject)}\n${message.text}`);
  }
}

/** Test mailer: keeps messages in memory. */
export class MemoryMailer implements Mailer {
  readonly sent: MailMessage[] = [];
  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
  clear(): void {
    this.sent.length = 0;
  }
}

export class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}
  async send(message: MailMessage): Promise<void> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [message.to], subject: message.subject, text: message.text }),
    });
    if (!res.ok) throw new Error(`Resend send failed with status ${res.status}`);
  }
}

export class SmtpMailer implements Mailer {
  constructor(
    private readonly smtpUrl: string,
    private readonly from: string,
  ) {}
  async send(message: MailMessage): Promise<void> {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.createTransport(this.smtpUrl);
    await transport.sendMail({ from: this.from, to: message.to, subject: message.subject, text: message.text });
  }
}

let override: Mailer | undefined;
let fromEnv: Mailer | undefined;

/** Tests can inject a mailer; otherwise one is built from MAIL_DRIVER. */
export function setMailer(mailer: Mailer | undefined): void {
  override = mailer;
}

export function getMailer(): Mailer {
  if (override) return override;
  if (fromEnv) return fromEnv;
  const driver = process.env.MAIL_DRIVER ?? "console";
  const from = process.env.MAIL_FROM ?? "SweepRewards <no-reply@example.com>";
  switch (driver) {
    case "console":
      fromEnv = new ConsoleMailer();
      break;
    case "resend": {
      const key = process.env.RESEND_API_KEY;
      if (!key) throw new Error("MAIL_DRIVER=resend requires RESEND_API_KEY");
      fromEnv = new ResendMailer(key, from);
      break;
    }
    case "smtp": {
      const url = process.env.SMTP_URL;
      if (!url) throw new Error("MAIL_DRIVER=smtp requires SMTP_URL");
      fromEnv = new SmtpMailer(url, from);
      break;
    }
    default:
      throw new Error(`Unknown MAIL_DRIVER: ${driver}`);
  }
  return fromEnv;
}
