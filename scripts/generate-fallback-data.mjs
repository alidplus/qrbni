#!/usr/bin/env node
/**
 * Generate fallback data from yaml files for Worker runtime.
 * Workers don't have fs access, so we pre-compile yaml to JSON at build time.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { load as yamlLoad } from "js-yaml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");

console.log("🔄 Generating fallback data from yaml files...");

// Read and parse yaml files
const cvPath = path.join(rootDir, "cv.yaml");
const servicesPath = path.join(rootDir, "content", "services.yaml");

const cvData = yamlLoad(fs.readFileSync(cvPath, "utf8"));
const servicesData = yamlLoad(fs.readFileSync(servicesPath, "utf8"));

// Generate TypeScript module
const output = `/**
 * Pre-compiled fallback data from cv.yaml and services.yaml
 * Generated at build time for Worker environments (no fs access).
 * DO NOT EDIT - run \`npm run generate-fallback-data\` to regenerate.
 */

export const cvData = ${JSON.stringify(cvData, null, 2)} as const;

export const servicesData = ${JSON.stringify(servicesData, null, 2)} as const;
`;

const outPath = path.join(rootDir, "src", "server", "fallback-data.ts");
fs.writeFileSync(outPath, output, "utf8");

console.log(`✅ Generated ${outPath}`);
console.log(`   CV entries: ${cvData.experience?.length ?? 0}`);
console.log(`   Service categories: ${servicesData.categories?.length ?? 0}`);
