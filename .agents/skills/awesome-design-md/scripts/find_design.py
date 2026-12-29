#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Quick search and lookup utility for awesome-design-md references."""

import argparse
import io
import re
import sys
from pathlib import Path

if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

REFS_DIR = Path(__file__).resolve().parent.parent / "references"


def parse_frontmatter(text: str) -> dict:
    meta = {}
    m = re.match(r"^---\r?\n([\s\S]*?)\r?\n---", text)
    if not m:
        return meta
    block = m.group(1)
    for key in ("name", "description", "source", "version"):
        km = re.search(rf"^{key}:\s*(.+)$", block, flags=re.MULTILINE)
        if km:
            meta[key] = km.group(1).strip().strip('"').strip("'")
    return meta


def main() -> int:
    parser = argparse.ArgumentParser(description="Search awesome-design-md DESIGN.md catalog")
    parser.add_argument("query", nargs="?", default="", help="Keywords to match across brand DESIGN.md specs")
    parser.add_argument("--brand", "-b", default="", help="Exact or partial brand folder name")
    parser.add_argument("--list", "-l", action="store_true", help="List all indexed brand folders")
    parser.add_argument("-n", "--max-results", type=int, default=6, help="Maximum results to print")
    args = parser.parse_args()

    if not REFS_DIR.exists():
        print(f"Error: references directory not found at {REFS_DIR}", file=sys.stderr)
        return 1

    brands = sorted(p.parent.name for p in REFS_DIR.glob("*/DESIGN.md"))
    if args.list:
        print(f"Available DESIGN.md systems ({len(brands)}):")
        print(", ".join(brands))
        return 0

    if args.brand:
        matches = [b for b in brands if args.brand.lower() in b.lower()]
        if not matches:
            print(f"No brand matched '{args.brand}'.")
            return 1
        for b in matches[: args.max_results]:
            doc = REFS_DIR / b / "DESIGN.md"
            text = doc.read_text(encoding="utf-8", errors="replace")
            meta = parse_frontmatter(text)
            print(f"=== {b} ({meta.get('name', b)}) ===")
            print(f"File: {doc}")
            if meta.get("description"):
                print(f"Description: {meta['description']}")
            print()
        return 0

    terms = [t.lower() for t in re.split(r"\s+", args.query.strip()) if t]
    if not terms:
        parser.print_help()
        return 0

    scored = []
    for b in brands:
        doc = REFS_DIR / b / "DESIGN.md"
        text = doc.read_text(encoding="utf-8", errors="replace")
        meta = parse_frontmatter(text)
        desc = meta.get("description", "")
        hay = f"{b}\n{meta.get('name','')}\n{desc}\n{text[:4000]}".lower()
        score = 0
        for t in terms:
            if t in b.lower():
                score += 10
            if t in desc.lower():
                score += 5
            score += min(hay.count(t), 5)
        if score > 0:
            scored.append((score, b, meta, doc))

    scored.sort(key=lambda item: (-item[0], item[1]))
    if not scored:
        print(f"No DESIGN.md matched query: '{args.query}'")
        return 0

    print(f"Top {min(len(scored), args.max_results)} of {len(scored)} matches for '{args.query}':\n")
    for score, b, meta, doc in scored[: args.max_results]:
        print(f"- {b} (score {score}) -> {doc}")
        if meta.get("description"):
            print(f"  {meta['description'][:240]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
