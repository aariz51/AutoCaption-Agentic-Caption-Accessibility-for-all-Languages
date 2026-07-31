import { config } from "dotenv";
import { google } from "googleapis";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const siteUrl = process.env.GSC_SITE_URL;
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!siteUrl || !keyFile) {
  console.error(
    "Missing GSC configuration. Set GOOGLE_APPLICATION_CREDENTIALS and GSC_SITE_URL (for example sc-domain:autocaption.app).",
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const readArg = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const isoDate = (date) => date.toISOString().slice(0, 10);
const daysAgo = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return isoDate(date);
};

const preset = readArg("--preset") ?? "28d";
const presetDays = { "7d": 7, "28d": 28, "3m": 90 };
const endDate = readArg("--end") ?? daysAgo(1);
const startDate = readArg("--start") ?? daysAgo(presetDays[preset] ?? 28);
const dimensions = (readArg("--dimensions") ?? "query,page")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const rowLimit = Number(readArg("--row-limit") ?? "25000");

if (!Number.isInteger(rowLimit) || rowLimit < 1 || rowLimit > 25000) {
  console.error("--row-limit must be an integer from 1 to 25000.");
  process.exit(1);
}

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/webmasters.readonly"],
});
const searchconsole = google.searchconsole({ version: "v1", auth });

const response = await searchconsole.searchanalytics.query({
  siteUrl,
  requestBody: {
    startDate,
    endDate,
    dimensions,
    rowLimit,
    startRow: 0,
    dataState: "final",
  },
});

console.log(
  JSON.stringify(
    {
      siteUrl,
      startDate,
      endDate,
      dimensions,
      rowCount: response.data.rows?.length ?? 0,
      rows: response.data.rows ?? [],
    },
    null,
    2,
  ),
);
