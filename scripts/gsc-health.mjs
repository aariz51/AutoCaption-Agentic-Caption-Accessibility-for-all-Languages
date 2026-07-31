import fs from "node:fs";
import { config } from "dotenv";
import { google } from "googleapis";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const siteUrl = process.env.GSC_SITE_URL;
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;

const fail = (message, details = {}) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        checkedAt: new Date().toISOString(),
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

if (!fs.existsSync(keyFile)) {
  fail("GOOGLE_APPLICATION_CREDENTIALS points to a missing file.", {
    siteUrl,
    keyFile,
  });
}

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/webmasters"],
});
const searchconsole = google.searchconsole({ version: "v1", auth });

const today = new Date();
const end = new Date(today);
end.setUTCDate(end.getUTCDate() - 1);
const start = new Date(today);
start.setUTCDate(start.getUTCDate() - 7);
const isoDate = (date) => date.toISOString().slice(0, 10);

try {
  const [sitesResponse, analyticsResponse, sitemapResponse, feedResponse] =
    await Promise.all([
      searchconsole.sites.list(),
      searchconsole.searchanalytics.query({
        siteUrl,
        requestBody: {
          startDate: isoDate(start),
          endDate: isoDate(end),
          dimensions: ["page"],
          rowLimit: 10,
          dataState: "final",
        },
      }),
      searchconsole.sitemaps.get({
        siteUrl,
        feedpath: "https://autocaption.app/sitemap.xml",
      }),
      searchconsole.sitemaps.get({
        siteUrl,
        feedpath: "https://autocaption.app/feed.xml",
      }),
    ]);

  const matchingSite = sitesResponse.data.siteEntry?.find(
    (entry) => entry.siteUrl === siteUrl,
  );

  if (!matchingSite) {
    fail("Authenticated account does not list the configured GSC property.", {
      siteUrl,
      listedSites: sitesResponse.data.siteEntry?.map((entry) => entry.siteUrl) ?? [],
    });
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        checkedAt: new Date().toISOString(),
        siteUrl,
        keyFilePresent: true,
        permissionLevel: matchingSite.permissionLevel,
        analyticsWindow: {
          startDate: isoDate(start),
          endDate: isoDate(end),
          rowCount: analyticsResponse.data.rows?.length ?? 0,
        },
        sitemap: {
          path: sitemapResponse.data.path,
          lastSubmitted: sitemapResponse.data.lastSubmitted,
          lastDownloaded: sitemapResponse.data.lastDownloaded,
          isPending: sitemapResponse.data.isPending,
          errors: sitemapResponse.data.errors,
          warnings: sitemapResponse.data.warnings,
          contents: sitemapResponse.data.contents,
        },
        feed: {
          path: feedResponse.data.path,
          type: feedResponse.data.type,
          lastSubmitted: feedResponse.data.lastSubmitted,
          lastDownloaded: feedResponse.data.lastDownloaded,
          isPending: feedResponse.data.isPending,
          errors: feedResponse.data.errors,
          warnings: feedResponse.data.warnings,
          contents: feedResponse.data.contents,
        },
      },
      null,
      2,
    ),
  );
} catch (error) {
  fail("Search Console API health check failed.", {
    siteUrl,
    keyFilePresent: true,
    error: error instanceof Error ? error.message : String(error),
  });
}
