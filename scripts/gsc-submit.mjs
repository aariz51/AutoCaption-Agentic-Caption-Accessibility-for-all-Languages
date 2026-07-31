import { config } from "dotenv";
import { google } from "googleapis";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const siteUrl = process.env.GSC_SITE_URL;
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const defaultFeeds = [
  "https://autocaption.app/sitemap.xml",
  "https://autocaption.app/feed.xml",
];

const fail = (message, details = {}) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        submittedAt: new Date().toISOString(),
        message,
        ...details,
      },
      null,
      2,
    ),
  );
  process.exit(1);
};

if (!siteUrl || !keyFile) {
  fail("Missing GSC_SITE_URL or GOOGLE_APPLICATION_CREDENTIALS.", {
    hasGscSiteUrl: Boolean(siteUrl),
    hasGoogleApplicationCredentials: Boolean(keyFile),
  });
}

const args = process.argv.slice(2);
const readArg = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const feeds =
  readArg("--feeds")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean) ?? defaultFeeds;

if (!feeds.length) {
  fail("No sitemap or feed URLs were provided.");
}

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/webmasters"],
});
const searchconsole = google.searchconsole({ version: "v1", auth });

const submissions = [];

for (const feedpath of feeds) {
  await searchconsole.sitemaps.submit({ siteUrl, feedpath });
  const status = await searchconsole.sitemaps.get({ siteUrl, feedpath });
  submissions.push({
    path: status.data.path,
    type: status.data.type,
    lastSubmitted: status.data.lastSubmitted,
    lastDownloaded: status.data.lastDownloaded,
    isPending: status.data.isPending,
    errors: status.data.errors,
    warnings: status.data.warnings,
    contents: status.data.contents,
  });
}

console.log(
  JSON.stringify(
    {
      ok: true,
      siteUrl,
      submittedAt: new Date().toISOString(),
      submissions,
    },
    null,
    2,
  ),
);
