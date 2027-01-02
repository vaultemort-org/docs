import fs from "node:fs";
import path from "node:path";
import { Marked } from "marked";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const CONTENT_DIR = path.join(ROOT, "content", "docs");
const TEMPLATE_DIR = path.join(ROOT, "templates");

const INCLUDE_LINE = /^<!--\s*include:([a-zA-Z0-9_-]+)\s*-->$/;
const CALLOUT_OPEN = /^:::(danger|warn)\s+(.+)$/;
const FIGURE_OPEN = /^:::figure\s+(.+)$/;
const CLI_OPEN = /^:::cli\s+([a-zA-Z0-9_-]+)(?:\s+(root|admin|member))?\s+(.+)$/;

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function highlightShell(code) {
  return code
    .split("\n")
    .map((line) => {
      if (line.trimStart().startsWith("#")) {
        return `<span class="t-dim">${escapeHtml(line)}</span>`;
      }

      let out = "";
      let i = 0;

      while (i < line.length) {
        if (line[i] === '"') {
          let end = i + 1;
          while (end < line.length && line[end] !== '"') {
            end++;
          }

          if (end < line.length) {
            end++;
          }

          const inner = escapeHtml(line.slice(i, end)).replace(
            /&lt;[A-Z0-9_]+&gt;/g,
            (match) => `<span class="t-ph">${match}</span>`,
          );
          out += `<span class="t-str">${inner}</span>`;
          i = end;
          continue;
        }

        if (i === 0 || /\s/.test(line[i - 1])) {
          const flagMatch = line.slice(i).match(/^(--?[a-zA-Z0-9-]*)(?=$|\s)/);
          if (flagMatch) {
            out += `<span class="t-flag">${escapeHtml(flagMatch[1])}</span>`;
            i += flagMatch[1].length;
            continue;
          }
        }

        const phMatch = line.slice(i).match(/^<[A-Z0-9_]+>/);
        if (phMatch) {
          out += `<span class="t-ph">${escapeHtml(phMatch[0])}</span>`;
          i += phMatch[0].length;
          continue;
        }

        out += escapeHtml(line[i]);
        i++;
      }

      return out;
    })
    .join("\n");
}

function parseFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: source };
  }

  const meta = {};
  for (const line of match[1].split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) {
      continue;
    }

    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    meta[key] = value;
  }

  return { meta, body: match[2] };
}

function parseHeadingMeta(rawText) {
  const match = rawText.match(/^(.*?)\s*\{([^}]+)\}\s*$/);
  if (!match) {
    return { text: rawText.trim(), id: null, nav: null };
  }

  const text = match[1].trim();
  const attrs = match[2];
  const idMatch = attrs.match(/#([a-zA-Z0-9_-]+)/);
  const navMatch = attrs.match(/nav=(?:"|&quot;)([^"&]+)(?:"|&quot;)/);

  return {
    text,
    id: idMatch ? idMatch[1] : null,
    nav: navMatch ? navMatch[1] : null,
  };
}

function readBlockUntilClose(lines, startIndex, openLine, fileName) {
  const inner = [];
  let i = startIndex + 1;

  while (i < lines.length && lines[i].trim() !== ":::") {
    inner.push(lines[i]);
    i++;
  }

  if (i >= lines.length) {
    throw new Error(`Unterminated block "${openLine}" in ${fileName}`);
  }

  return { inner, nextIndex: i + 1 };
}

function preprocessBlocks(markdown, includes, markedInline, fileName) {
  const lines = markdown.split("\n");
  const out = [];
  const placeholders = [];
  const cliNav = [];
  let i = 0;

  function addPlaceholder(html) {
    const token = `<!--BLOCK_${placeholders.length}-->`;
    placeholders.push({ token, html });
    out.push(token);
  }

  while (i < lines.length) {
    const line = lines[i];

    const includeMatch = line.trim().match(INCLUDE_LINE);
    if (includeMatch) {
      const name = includeMatch[1];
      if (!includes[name]) {
        throw new Error(`Unknown include: ${name} in ${fileName}`);
      }

      addPlaceholder(includes[name]);
      i++;
      continue;
    }

    const calloutMatch = line.match(CALLOUT_OPEN);
    if (calloutMatch) {
      const [, kind, label] = calloutMatch;
      const block = readBlockUntilClose(lines, i, line, fileName);
      const bodyHtml = markedInline.parse(block.inner.join("\n").trim()).trim();

      addPlaceholder(
        `<div class="callout callout-${kind}">\n` +
          `  <span class="callout-label">${escapeHtml(label.trim())}</span>\n` +
          `  ${bodyHtml}\n` +
          `</div>`,
      );
      i = block.nextIndex;
      continue;
    }

    const figureMatch = line.match(FIGURE_OPEN);
    if (figureMatch) {
      const [base, lightAlt, darkAlt] = figureMatch[1].split("|").map((s) => s.trim());
      const block = readBlockUntilClose(lines, i, line, fileName);
      const caption = block.inner.join(" ").trim();
      const safeBase = escapeHtml(base);

      addPlaceholder(
        `<figure class="doc-figure">\n` +
          `  <div class="img-wrap">\n` +
          `    <img class="img-light" src="${safeBase}-light.png" alt="${escapeHtml(lightAlt)}" loading="lazy" decoding="async" />\n` +
          `    <img class="img-dark" src="${safeBase}-dark.png" alt="${escapeHtml(darkAlt)}" loading="lazy" decoding="async" />\n` +
          `  </div>\n` +
          `  <figcaption>${escapeHtml(caption)}</figcaption>\n` +
          `</figure>`,
      );
      i = block.nextIndex;
      continue;
    }

    const cliMatch = line.match(CLI_OPEN);
    if (cliMatch) {
      const [, id, role, title] = cliMatch;
      const block = readBlockUntilClose(lines, i, line, fileName);
      const chip = role ? `\n    <span class="chip chip-${role}">${role}</span>` : "";
      const bodyHtml = markedInline.parse(block.inner.join("\n").trim()).trim();
      const shortLabel = title
        .replace(/^vaultemort\s+/, "")
        .replace(/\s*\/.*$/, "")
        .trim();

      cliNav.push({ id, label: escapeHtml(shortLabel) });
      addPlaceholder(
        `<div class="cli-entry">\n` +
          `  <div class="cli-head">\n` +
          `    <h3 id="${id}">${escapeHtml(title.trim())}</h3>${chip}\n` +
          `  </div>\n` +
          `  ${bodyHtml}\n` +
          `</div>`,
      );
      i = block.nextIndex;
      continue;
    }

    out.push(line);
    i++;
  }

  return { markdown: out.join("\n"), placeholders, cliNav };
}

function restorePlaceholders(html, placeholders) {
  let result = html;
  for (const { token, html: blockHtml } of placeholders) {
    result = result.replace(token, () => blockHtml);
  }

  return result;
}

function createMarkdownParser(navCollector) {
  const marked = new Marked({ gfm: true, breaks: false });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const raw = this.parser.parseInline(tokens);
        const { text, id, nav } = parseHeadingMeta(raw);

        if (id && nav !== "none") {
          navCollector.push({ id, label: nav || text });
        }

        const idAttr = id ? ` id="${id}"` : "";
        return `<h${depth}${idAttr}>${text}</h${depth}>\n`;
      },

      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
        const isExternal = /^https?:\/\//.test(href);
        const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
        return `<a href="${escapeHtml(href)}"${titleAttr}${extra}>${text}</a>`;
      },

      code({ text, lang }) {
        const info = (lang || "").trim();
        const labelMatch = info.match(/label="([^"]+)"/);
        const idMatch = info.match(/id="([^"]+)"/);
        const baseLang = info.split(/\s+/)[0] || "";
        const highlighted =
          baseLang === "sh" && labelMatch ? highlightShell(text) : escapeHtml(text);

        if (labelMatch) {
          const label = labelMatch[1];
          const id = idMatch ? idMatch[1] : `code-${label}`;
          return (
            `<div class="code-block">\n` +
            `  <div class="code-block-head">\n` +
            `    <span>${escapeHtml(label)}</span>\n` +
            `    <button class="copy-btn" type="button" data-copy="${escapeHtml(id)}">Copy</button>\n` +
            `  </div>\n` +
            `  <pre id="${escapeHtml(id)}"><code>${highlighted}</code></pre>\n` +
            `</div>\n`
          );
        }

        return `<div class="code-block"><pre><code>${highlighted}</code></pre></div>\n`;
      },

      table(token) {
        const rows = token.rows
          .map((row) => {
            const cells = row
              .map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`)
              .join("");
            return `  <tr>${cells}</tr>`;
          })
          .join("\n");

        return `<table class="flags-table">\n${rows}\n</table>\n`;
      },
    },
  });

  return marked;
}

function renderSidebar(groups) {
  return groups
    .map((group) => {
      const items = group.items
        .map((item) => `            <li><a href="#${item.id}">${item.label}</a></li>`)
        .join("\n");
      return (
        `        <div class="nav-group">\n` +
        `          <p class="nav-group-title">${escapeHtml(group.title)}</p>\n` +
        `          <ul>\n` +
        `${items}\n` +
        `          </ul>\n` +
        `        </div>`
      );
    })
    .join("\n\n");
}

function writeDist(docsHtml) {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, "docs"), { recursive: true });

  fs.copyFileSync(path.join(ROOT, "index.html"), path.join(DIST, "index.html"));
  fs.copyFileSync(path.join(ROOT, "404.html"), path.join(DIST, "404.html"));
  fs.copyFileSync(path.join(ROOT, ".nojekyll"), path.join(DIST, ".nojekyll"));
  fs.cpSync(path.join(ROOT, "assets"), path.join(DIST, "assets"), { recursive: true });
  fs.writeFileSync(path.join(DIST, "docs", "index.html"), docsHtml);
}

function buildDocs() {
  const includes = {
    "architecture-diagram": fs.readFileSync(
      path.join(TEMPLATE_DIR, "architecture-diagram.svg"),
      "utf8",
    ),
  };

  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith(".md"))
    .sort();

  const sidebarGroups = [];
  const sectionsHtml = [];
  const markedInline = createMarkdownParser([]);

  for (const file of files) {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8").replaceAll("\r\n", "\n");
    const { meta, body } = parseFrontmatter(raw);
    const { markdown, placeholders, cliNav } = preprocessBlocks(
      body,
      includes,
      markedInline,
      file,
    );

    const headingNav = [];
    const marked = createMarkdownParser(headingNav);
    const rendered = restorePlaceholders(marked.parse(markdown), placeholders);

    const finalNav = meta.navSource === "cli" ? cliNav : headingNav;
    if (meta.group && finalNav.length > 0) {
      sidebarGroups.push({ title: meta.group, items: finalNav });
    }

    sectionsHtml.push(rendered.trim());
  }

  const sidebarHtml = renderSidebar(sidebarGroups);
  const template = fs.readFileSync(path.join(TEMPLATE_DIR, "docs.html"), "utf8");
  const docsHtml = template
    .replace("{{SIDEBAR}}", () => sidebarHtml)
    .replace("{{CONTENT}}", () => sectionsHtml.join("\n\n"));

  writeDist(docsHtml);
  console.log(`Built dist/ (${files.length} markdown sections)`);
}

buildDocs();
