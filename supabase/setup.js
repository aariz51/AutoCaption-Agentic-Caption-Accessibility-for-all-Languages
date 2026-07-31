// Run the Supabase schema setup with credentials from the local environment.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script."
  );
}

async function run() {
  const [{ createClient }, { readFile }] = await Promise.all([
    import("@supabase/supabase-js"),
    import("node:fs/promises"),
  ]);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const sql = await readFile("supabase/schema.sql", "utf-8");
  const statements = sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(
      (statement) => statement.length > 0 && !statement.startsWith("--")
    );

  console.log(`Running ${statements.length} SQL statements...`);

  for (let index = 0; index < statements.length; index += 1) {
    const statement = statements[index];
    const preview = statement.substring(0, 80).replace(/\n/g, " ");

    try {
      const { error } = await supabase.rpc("exec_sql", {
        query: `${statement};`,
      });

      if (error) {
        console.log(`  [${index + 1}] Note: ${error.message.substring(0, 80)}`);
      } else {
        console.log(`  [${index + 1}] OK ${preview}...`);
      }
    } catch {
      console.log(`  [${index + 1}] Skip: ${preview}...`);
    }
  }

  const { error } = await supabase.from("profiles").select("count").limit(1);
  if (error) {
    console.log("\nprofiles table NOT found:", error.message);
    console.log(
      "\nRun supabase/schema.sql manually from the Supabase Dashboard SQL Editor."
    );
  } else {
    console.log("\nprofiles table exists. Schema ready.");
  }

  console.log("\nCreating storage buckets...");

  const { error: videoError } = await supabase.storage.createBucket("videos", {
    public: false,
    fileSizeLimit: 524288000,
    allowedMimeTypes: [
      "video/mp4",
      "video/quicktime",
      "video/webm",
      "video/x-msvideo",
    ],
  });
  console.log("  videos bucket:", videoError ? videoError.message : "created");

  const { error: captionsError } = await supabase.storage.createBucket(
    "captions",
    {
      public: true,
      fileSizeLimit: 10485760,
      allowedMimeTypes: ["text/plain", "text/vtt", "application/x-subrip"],
    }
  );
  console.log(
    "  captions bucket:",
    captionsError ? captionsError.message : "created"
  );

  console.log("\nDone!");
}

run().catch(console.error);
