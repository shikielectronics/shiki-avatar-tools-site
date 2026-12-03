"""Render repository Markdown into the checked-in static guide pages."""
from pathlib import Path
import re

import markdown

ROOT = Path(__file__).resolve().parents[1]
START = "<!-- guide:start -->"
END = "<!-- guide:end -->"

for source_dir in sorted((ROOT / "docs/content").iterdir()):
    if not source_dir.is_dir():
        continue
    page = ROOT / "docs" / f"{source_dir.name}.html"
    source = page.read_text(encoding="utf-8")
    if source.count(START) != 1 or source.count(END) != 1:
        raise ValueError(f"{page.name}: expected one guide region")
    if not (source_dir / "ja.md").is_file():
        raise ValueError(f"{page.name}: Japanese fallback is missing")
    toc_ids = re.findall(r'href="#([^"]+)"', source.split(START)[0].split('class="guide-toc"')[1])
    articles = []
    for document in sorted(source_dir.glob("*.md")):
        locale = document.stem
        body = markdown.markdown(document.read_text(encoding="utf-8-sig"), extensions=[
            "attr_list", "fenced_code", "tables",
        ])
        topics = re.findall(r'<h2 id="([a-z0-9-]+)">', body)
        if topics != toc_ids:
            raise ValueError(f"{document}: heading IDs must match the page table of contents")
        def annotate(match):
            anchor = match[1]
            initial_id = f' id="{anchor}"' if locale == "ja" else ""
            return f'<h2{initial_id} data-topic="{anchor}">'
        body = re.sub(r'<h2 id="([a-z0-9-]+)">', annotate, body)
        hidden = "" if locale == "ja" else " hidden"
        articles.append(f'<article class="markdown-body" lang="{locale}" data-doc-locale="{locale}"{hidden}>\n{body}\n</article>')
    before, rest = source.split(START, 1)
    after = rest.split(END, 1)[1]
    page.write_text(before + START + "\n" + "\n".join(articles) + "\n" + END + after, encoding="utf-8", newline="\n")
