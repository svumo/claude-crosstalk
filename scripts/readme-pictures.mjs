#!/usr/bin/env node
// Draws the README's terminal pictures, assets/<scene>.svg, from scripts/readme-scenes.mjs.
//
//   node scripts/readme-pictures.mjs           write them
//   node scripts/readme-pictures.mjs --check   only say whether the files are up to date

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCENES } from "./readme-scenes.mjs";

const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const COLUMNS = 92;
const CELL = 11.4; // one character's width at SIZE, held by textLength whatever the font
const SIZE = 19;
const LINE = 29;
const LEFT = 40;
const TOP = 104;
const WIDTH = 1200;
const ACCENT = "#a78bfa";
const TEAL = "#5eead4";
const TEXT = "#e2e8f0";
const MUTED = "#94a3b8";

const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Breaks at spaces, keeping a line's own indent on what it wraps to.
function wrap(text, columns) {
  return text.split("\n").flatMap((line) => {
    const indent = line.match(/^ */)[0];
    const lines = [];
    let current = indent;
    for (const word of line.slice(indent.length).split(" ")) {
      const next = current === indent ? indent + word : current + " " + word;
      if (next.length > columns && current !== indent) {
        lines.push(current);
        current = indent + word;
      } else {
        current = next;
      }
    }
    return [...lines, current];
  });
}

const row = (text, x, y, fill, weight = 400) => {
  const lead = text.length - text.trimStart().length;
  const body = text.trim();
  return body === "" ? "" : '<text x="' + (x + lead * CELL).toFixed(1) + '" y="' + y + '" font-size="' + SIZE + '" font-weight="' + weight + '" fill="' + fill + '" textLength="' + (body.length * CELL).toFixed(1) + '" lengthAdjust="spacingAndGlyphs">' + esc(body) + "</text>";
};

function draw(scene) {
  const out = [];
  let y = TOP;
  for (const [kind, text] of scene.lines) {
    if (kind === "you") {
      const lines = wrap(text, COLUMNS);
      out.push('<rect x="' + (LEFT - 14) + '" y="' + (y - 22) + '" width="' + (WIDTH - 2 * LEFT + 28) + '" height="' + (lines.length * LINE + 4) + '" rx="8" fill="#ffffff" fill-opacity="0.07"/>');
      out.push(row("❯", LEFT, y, ACCENT, 700));
      for (const line of lines) {
        out.push(row(line, LEFT + 2 * CELL, y, "#ffffff", 600));
        y += LINE;
      }
    } else if (kind === "cut") {
      y -= 18;
      out.push(row("…", LEFT, y, MUTED));
      y += LINE;
    } else if (kind === "ask") {
      const [question, ...choices] = text.split("\n");
      const lines = wrap(question, COLUMNS - 2);
      out.push('<rect x="' + (LEFT - 13) + '" y="' + (y - 26) + '" width="' + (WIDTH - 2 * LEFT + 26) + '" height="' + ((lines.length + choices.length) * LINE + 26) + '" rx="12" fill="none" stroke="' + ACCENT + '" stroke-width="2"/>');
      y += 6;
      for (const line of lines) {
        out.push(row(line, LEFT + 8, y, "#ffffff", 600));
        y += LINE;
      }
      choices.forEach((choice, i) => {
        out.push(row((i === 0 ? "❯ " : "  ") + (i + 1) + ". " + choice, LEFT + 8, y, i === 0 ? ACCENT : MUTED));
        y += LINE;
      });
      y += 8;
    } else {
      wrap(text, COLUMNS + 2).forEach((line, i) => {
        const isHead = kind === "in" && i === 0 && text.includes("\n"); // a sender's line, not the message
        out.push(row(line, LEFT, y, isHead ? TEAL : kind === "in" ? "#ffffff" : TEXT, isHead ? 700 : 400));
        y += LINE;
      });
    }
    y += 18;
  }
  const height = y - 6;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + WIDTH + " " + height + '" width="' + WIDTH + '" height="' + height + '" role="img" aria-label="' + esc(scene.alt) + '" font-family="ui-monospace,SFMono-Regular,\'Cascadia Mono\',Menlo,Consolas,\'DejaVu Sans Mono\',monospace">',
    '<defs><linearGradient id="panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1b3a"/><stop offset="1" stop-color="#0b1020"/></linearGradient></defs>',
    '<rect width="' + WIDTH + '" height="' + height + '" rx="20" fill="url(#panel)"/>',
    '<path d="M0 58H' + WIDTH + '" stroke="#ffffff" stroke-opacity="0.12"/>',
    '<circle cx="36" cy="29" r="7" fill="#8b5cf6"/><circle cx="60" cy="29" r="7" fill="#2dd4bf"/><circle cx="84" cy="29" r="7" fill="#7dd3fc"/>',
    '<text x="' + WIDTH / 2 + '" y="35" font-size="17" fill="' + MUTED + '" text-anchor="middle">' + esc(scene.title) + "</text>",
    ...out.filter(Boolean),
    "</svg>", "",
  ].join("\n");
}

let stale = 0;
for (const [name, scene] of Object.entries(SCENES)) {
  const path = join(assets, name + ".svg");
  const svg = draw(scene);
  if (process.argv.includes("--check")) {
    let had = "";
    try {
      had = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    } catch {
      // not drawn yet
    }
    if (had !== svg) {
      stale += 1;
      console.log("out of date: assets/" + name + ".svg");
    }
  } else {
    writeFileSync(path, svg);
    console.log("wrote assets/" + name + ".svg");
  }
}
process.exit(stale ? 1 : 0);
