export interface ServerConfig {
  appUrl: string;
  appOrigin: string;
  secureCookies: boolean;
  trustProxy: boolean;
}

export function getServerConfig(): ServerConfig {
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const origin = new URL(appUrl).origin;
  return {
    appUrl,
    appOrigin: origin,
    secureCookies: origin.startsWith("https://"),
    trustProxy: process.env.TRUST_PROXY === "true",
  };
}
