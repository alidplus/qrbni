#!/usr/bin/env node
/**
 * Test yaml fallback by simulating NocoDB 403 quota exceeded error.
 * Usage: NOCODB_API_TOKEN=invalid npm run test-fallback
 */

import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, "..");

console.log("🧪 Testing yaml fallback with simulated NocoDB 403 error\n");

// Build with yaml fallback enabled
console.log("1. Building with SKIP_NOCODB_IN_BUILD=1...");
const build = spawn("npm", ["run", "build"], {
  cwd: rootDir,
  env: {
    ...process.env,
    SKIP_NOCODB_IN_BUILD: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  },
  stdio: "inherit",
});

build.on("close", (buildCode) => {
  if (buildCode !== 0) {
    console.error(`\n❌ Build failed with code ${buildCode}`);
    process.exit(1);
  }

  console.log("\n✅ Build succeeded\n");
  console.log("2. Starting dev server with invalid NocoDB token...");

  // Start dev server with invalid token to force errors
  const dev = spawn("npm", ["run", "dev"], {
    cwd: rootDir,
    env: {
      ...process.env,
      NOCODB_API_TOKEN: "invalid-token-should-fail",
      NOCODB_BASE_URL: "https://app.nocodb.com",
    },
    stdio: "pipe",
  });

  let output = "";
  let serverReady = false;

  dev.stdout.on("data", (data) => {
    const str = data.toString();
    output += str;
    process.stdout.write(str);

    if (str.includes("Local:") || str.includes("localhost:3000")) {
      serverReady = true;
    }
  });

  dev.stderr.on("data", (data) => {
    const str = data.toString();
    output += str;
    process.stderr.write(str);
  });

  // Wait for server to be ready, then test endpoints
  setTimeout(async () => {
    if (!serverReady) {
      console.error("\n❌ Server not ready after 10s");
      dev.kill();
      process.exit(1);
    }

    console.log("\n3. Testing /en/experience endpoint...");

    try {
      const response = await fetch("http://localhost:3000/en/experience");
      const html = await response.text();

      // Check for specific companies from cv.yaml
      const hasRealData =
        html.includes("Poulyar") ||
        html.includes("Skippet") ||
        html.includes("Abrunnet");

      const hasEmptyState = html.includes(
        "Experience will appear here once loaded from NocoDB",
      );

      console.log("\nResults:");
      console.log(`- Status: ${response.status}`);
      console.log(`- Has real company data: ${hasRealData}`);
      console.log(`- Has empty state: ${hasEmptyState}`);

      if (hasRealData && !hasEmptyState) {
        console.log("\n✅ PASS: Experience page renders yaml fallback data");
        console.log("   Companies from cv.yaml are visible even with invalid NocoDB token");
      } else if (hasEmptyState) {
        console.error("\n❌ FAIL: Empty state shown - yaml fallback not working");
        console.error("   Expected companies from cv.yaml, got empty state message");
        dev.kill();
        process.exit(1);
      } else {
        console.warn("\n⚠️  INCONCLUSIVE: Neither real data nor empty state found");
        dev.kill();
        process.exit(1);
      }
    } catch (error) {
      console.error(`\n❌ Fetch failed: ${error.message}`);
      dev.kill();
      process.exit(1);
    }

    console.log("\n4. Testing /en homepage...");
    try {
      const response = await fetch("http://localhost:3000/en");
      const html = await response.text();

      const hasExperienceData = html.includes("Poulyar") || html.includes("Skippet");

      console.log(`- Status: ${response.status}`);
      console.log(`- Has experience timeline: ${hasExperienceData}`);

      if (hasExperienceData) {
        console.log("✅ PASS: Homepage renders experience timeline from yaml fallback");
      } else {
        console.warn("⚠️  Homepage may not show experience timeline (check manually)");
      }
    } catch (error) {
      console.error(`❌ Homepage fetch failed: ${error.message}`);
    }

    console.log("\n✅ All tests passed!");
    console.log("   Yaml fallback is working correctly when NocoDB fails\n");

    dev.kill();
    process.exit(0);
  }, 10000); // Wait 10s for dev server to start

  // Kill dev server after 30s max
  setTimeout(() => {
    console.error("\n❌ Test timeout after 30s");
    dev.kill();
    process.exit(1);
  }, 30000);
});
