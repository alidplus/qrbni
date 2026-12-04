#!/usr/bin/env node
/**
 * Generate static data from yaml files and MDX blog posts for Worker runtime.
 * Workers don't have fs access, so we pre-compile everything to JSON at build time.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { load as yamlLoad } from "js-yaml";
import matter from "gray-matter";
import readingTime from "reading-time";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, "..");

console.log("🔄 Generating static data from yaml files and blog posts...");

// Read and parse yaml files
const cvPath = path.join(rootDir, "cv.yaml");
const servicesPath = path.join(rootDir, "content", "services.yaml");

const cvData = yamlLoad(fs.readFileSync(cvPath, "utf8"));
const servicesData = yamlLoad(fs.readFileSync(servicesPath, "utf8"));

// Read and parse MDX blog posts - pre-compile MDX for Worker runtime
async function parseBlogPosts(locale) {
  const blogDir = path.join(rootDir, "content", "blog", locale);
  if (!fs.existsSync(blogDir)) {
    return [];
  }
  
  const files = fs.readdirSync(blogDir).filter(f => f.endsWith(".mdx"));
  
  const posts = await Promise.all(files.map(async (file) => {
    const filePath = path.join(blogDir, file);
    const fileContent = fs.readFileSync(filePath, "utf8");
    const { data, content } = matter(fileContent);
    
    // Compile MDX to HTML for Cloudflare Workers
    const htmlContent = await remark()
      .use(remarkGfm)
      .use(remarkHtml, { sanitize: false })
      .process(content);
    
    return {
      slug: data.slug || file.replace(/\.mdx$/, ""),
      title: data.title || "Untitled",
      date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
      description: data.description || "",
      tags: Array.isArray(data.tags) ? data.tags : [],
      draft: data.draft === true,
      readingTime: readingTime(content).text,
      locale,
      htmlContent: String(htmlContent), // pre-compiled HTML
    };
  }));
  
  return posts;
}

const blogPostsEn = await parseBlogPosts("en");
const blogPostsFa = await parseBlogPosts("fa");
const blogPosts = { en: blogPostsEn, fa: blogPostsFa };

// Generate TypeScript module
const output = `/**
 * Pre-compiled static data from cv.yaml, services.yaml, and blog posts
 * Generated at build time for Worker environments (no fs access).
 * DO NOT EDIT - run \`npm run generate-static-data\` to regenerate.
 */

export const cvData = ${JSON.stringify(cvData, null, 2)} as const;

export const servicesData = ${JSON.stringify(servicesData, null, 2)} as const;

export const blogPosts = ${JSON.stringify(blogPosts, null, 2)} as const;
`;

const outPath = path.join(rootDir, "src", "lib", "static-data.ts");
fs.writeFileSync(outPath, output, "utf8");

console.log(`✅ Generated ${outPath}`);
console.log(`   CV entries: ${cvData.experience?.length ?? 0}`);
console.log(`   Service categories: ${servicesData.categories?.length ?? 0}`);
console.log(`   Blog posts (en): ${blogPostsEn.length}`);
console.log(`   Blog posts (fa): ${blogPostsFa.length}`);
