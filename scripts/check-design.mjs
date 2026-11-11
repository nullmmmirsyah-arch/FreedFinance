import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const HEX_LITERAL = /(['"`])#[0-9a-fA-F]{3,8}\1/;
const ARBITRARY_COLOR_CLASS = /(?:bg|text|border|fill|stroke)-\[#/i;
const STYLE_SHEET_CREATE = /StyleSheet\.create\s*\(/;

const MESSAGES = {
  R3: "Hex color literal is forbidden. Use a semantic token class (e.g. bg-primary dark:bg-primary-dark).",
  R4: "Arbitrary color class is forbidden. Use a semantic token class.",
  R5: "StyleSheet.create is forbidden here. Use className; inline style only for dynamic non-color values.",
};

export function findViolations(content) {
  const violations = [];

  content.split(/\r?\n/).forEach((line, index) => {
    const rules = [
      ["R3", HEX_LITERAL],
      ["R4", ARBITRARY_COLOR_CLASS],
      ["R5", STYLE_SHEET_CREATE],
    ];

    for (const [rule, pattern] of rules) {
      if (pattern.test(line)) {
        violations.push({ rule, line: index + 1, message: MESSAGES[rule] });
      }
    }
  });

  return violations;
}

function kebabCase(key) {
  return key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split(/\r?\n/).length;
}

function sourceFiles(dir) {
  let entries;

  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const files = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...sourceFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

export function checkProject(root) {
  const violations = [];
  const cssPath = join(root, "global.css");
  const css = readFileSync(cssPath, "utf8");
  const cssFile = relative(root, cssPath);
  const themeBlock = css.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  const cssTokens = new Map();

  for (const match of themeBlock.matchAll(
    /--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g,
  )) {
    const [, name, hex] = match;
    const isDark = name.endsWith("-dark");
    const base = isDark ? name.slice(0, -"-dark".length) : name;
    const entry = cssTokens.get(base) ?? {};
    entry[isDark ? "dark" : "light"] = hex.toLowerCase();
    entry.line = lineNumberAt(css, match.index ?? 0);
    cssTokens.set(base, entry);
  }

  const themePath = join(root, "src", "constants", "theme.ts");
  const themeSource = readFileSync(themePath, "utf8");
  const themeFile = relative(root, themePath);
  const entryPattern =
    /^ {2}(\w+):\s*\{\s*light:\s*["'](#[0-9A-Fa-f]{6})["'],\s*dark:\s*["'](#[0-9A-Fa-f]{6})["']\s*\},?$/gm;
  const themeTokens = new Set();

  for (const match of themeSource.matchAll(entryPattern)) {
    const [, key, light, dark] = match;
    const kebab = kebabCase(key);
    themeTokens.add(kebab);
    const line = lineNumberAt(themeSource, match.index ?? 0);
    const cssEntry = cssTokens.get(kebab);

    if (!cssEntry) {
      violations.push({
        file: themeFile,
        rule: "R2",
        line,
        message: `Token "${kebab}" is not defined in global.css @theme.`,
      });
      continue;
    }

    for (const [mode, value] of [
      ["light", light],
      ["dark", dark],
    ]) {
      if (!cssEntry[mode]) {
        violations.push({
          file: themeFile,
          rule: "R2",
          line,
          message: `Missing --color-${kebab}${mode === "dark" ? "-dark" : ""} (${mode}) in global.css @theme.`,
        });
      } else if (cssEntry[mode] !== value.toLowerCase()) {
        violations.push({
          file: themeFile,
          rule: "R1",
          line,
          message: `${key}.${mode} is ${value} but global.css has ${cssEntry[mode]} (token drift).`,
        });
      }
    }
  }

  for (const [kebab, entry] of cssTokens) {
    if (!themeTokens.has(kebab)) {
      violations.push({
        file: cssFile,
        rule: "R2",
        line: entry.line ?? 1,
        message: `--color-${kebab} exists in global.css but not in src/constants/theme.ts.`,
      });
    }
  }

  for (const dir of ["src/app", "src/components"]) {
    for (const file of sourceFiles(join(root, dir))) {
      const content = readFileSync(file, "utf8");

      for (const violation of findViolations(content)) {
        violations.push({ file: relative(root, file), ...violation });
      }
    }
  }

  return violations;
}

const isCli =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCli) {
  const rootFlag = process.argv.indexOf("--root");
  const root = rootFlag === -1 ? process.cwd() : process.argv[rootFlag + 1];
  const violations = checkProject(root);

  for (const violation of violations) {
    console.error(
      `${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`,
    );
  }

  if (violations.length > 0) {
    console.error(`\n${violations.length} design violation(s) found.`);
    process.exit(1);
  }

  console.log("Design check passed.");
}
