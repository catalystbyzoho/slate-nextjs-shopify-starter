import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const uiDir = path.join(rootDir, "src", "components", "ui");

// 1. Ensure any UI primitive using React context/client hooks has "use client"
for (const file of fs.readdirSync(uiDir)) {
  if (!file.endsWith(".jsx")) continue;
  const filePath = path.join(uiDir, file);
  let content = fs.readFileSync(filePath, "utf8");

  const needsClient =
    /@base-ui\/react|@phosphor-icons\/react|createContext|useState|useEffect|useRef/.test(
      content
    );
  const hasUseClient = /^\s*["']use client["']/.test(content);

  if (needsClient && !hasUseClient) {
    content = `"use client"\n\n${content}`;
    fs.writeFileSync(filePath, content, "utf8");
  }
}

// 2. Sync buttonVariants into button-variants.js so Server Components can call it
const buttonPath = path.join(uiDir, "button.jsx");
if (fs.existsSync(buttonPath)) {
  const buttonContent = fs.readFileSync(buttonPath, "utf8");
  const match = buttonContent.match(
    /const buttonVariants = cva\([\s\S]*?\n\)\s*;?/
  );
  if (match) {
    const variantsContent = `import { cva } from "class-variance-authority";\n\n${match[0]}\n\nexport { buttonVariants };\n`;
    fs.writeFileSync(
      path.join(uiDir, "button-variants.js"),
      variantsContent,
      "utf8"
    );
  }
}

// 3. Ensure PaginationLink uses Next.js Link instead of a raw <a> tag
const paginationPath = path.join(uiDir, "pagination.jsx");
if (fs.existsSync(paginationPath)) {
  let paginationContent = fs.readFileSync(paginationPath, "utf8");
  if (!paginationContent.includes('from "next/link"')) {
    paginationContent = paginationContent.replace(
      /import \* as React from "react"\n/,
      'import * as React from "react"\nimport Link from "next/link"\n'
    );
  }
  paginationContent = paginationContent.replace(
    /render=\{\s*<a\b/,
    "render={\n        <Link"
  );
  fs.writeFileSync(paginationPath, paginationContent, "utf8");
}

console.log("Synced shadcn UI components for Next.js App Router.");
