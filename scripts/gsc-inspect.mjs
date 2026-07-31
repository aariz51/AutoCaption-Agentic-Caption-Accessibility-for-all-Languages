import { config } from "dotenv";
import { google } from "googleapis";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const siteUrl = process.env.GSC_SITE_URL;
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
const siteBase = "https://autocaption.app";

if (!siteUrl || !keyFile) {
  console.error(
    "Missing GSC configuration. Set GOOGLE_APPLICATION_CREDENTIALS and GSC_SITE_URL.",
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const readArg = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const defaultPaths = [
  "/",
  "/caption",
  "/pricing",
  "/roman-urdu-caption-generator",
  "/blog",
  "/blog/ai-video-editing-2026",
  "/blog/ai-video-editor-vs-manual",
  "/blog/edit-videos-for-social-media",
  "/blog/repurpose-youtube-videos-into-shorts-captions",
  "/blog/podcast-clip-captions-reels-shorts",
  "/blog/choose-caption-app-for-video",
  "/blog/captions-vs-subtitles",
  "/blog/srt-vs-vtt-subtitle-files",
  "/blog/caption-line-breaks-short-form-video",
  "/blog/ugc-video-captions-product-demos",
];

const rawUrls = readArg("--urls")
  ?.split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const inspectionUrls = (rawUrls?.length ? rawUrls : defaultPaths).map((value) => {
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  return `${siteBase}${value.startsWith("/") ? value : `/${value}`}`;
});

const auth = new google.auth.GoogleAuth({
  keyFile,
  scopes: ["https://www.googleapis.com/auth/webmasters"],
});
const searchconsole = google.searchconsole({ version: "v1", auth });

const rows = [];

for (const inspectionUrl of inspectionUrls) {
  const response = await searchconsole.urlInspection.index.inspect({
    requestBody: {
      inspectionUrl,
      siteUrl,
      languageCode: "en-US",
    },
  });
  const status = response.data.inspectionResult?.indexStatusResult ?? {};
  rows.push({
    url: inspectionUrl,
    verdict: status.verdict,
    coverageState: status.coverageState,
    robotsTxtState: status.robotsTxtState,
    indexingState: status.indexingState,
    pageFetchState: status.pageFetchState,
    googleCanonical: status.googleCanonical,
    userCanonical: status.userCanonical,
    lastCrawlTime: status.lastCrawlTime,
    sitemap: status.sitemap,
    referringUrls: status.referringUrls,
  });
}

console.log(
  JSON.stringify(
    {
      siteUrl,
      checkedAt: new Date().toISOString(),
      inspectedCount: rows.length,
      rows,
    },
    null,
    2,
  ),
);
