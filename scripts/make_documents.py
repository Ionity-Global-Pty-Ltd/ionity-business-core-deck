"""Build branded Word (.docx) and PDF versions of the three BUSINESS CORE documents.

  python scripts/make_documents.py

Word: python-docx (Word-compatible, inline brand, tables, headings, page footer with document id / Policy 986 AED).
PDF : Chrome headless (--print-to-pdf) rendering an on-brand print stylesheet over the same markdown.
Writes to dist/ and copies to the repo root docs/ for GitHub download.
"""
import os, re, sys, subprocess, tempfile, shutil, html as H

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "source")
DIST = os.path.join(ROOT, "dist")
DOCS_OUT = os.path.join(ROOT, "docs")
DOCS = [
    ("01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md", "ION-BIZ-CORE-2026-001", "IONITY GLOBAL — Business Overview 2026"),
    ("02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md", "ION-CAI-BLUEPRINT-2026-001", "IONITY GLOBAL — Cloud & AI Implementation Blueprint 2026"),
    ("03_GITHUB_DELIVERY_AND_HOSTING_README.md", "ION-DECK-DELIVERY-2026-001", "IONITY GLOBAL — GitHub Delivery & Hosting (BUSINESS CORE Node)"),
]
os.makedirs(DIST, exist_ok=True)
os.makedirs(DOCS_OUT, exist_ok=True)

def split_front_matter(raw):
    m = re.match(r"^---\r?\n([\s\S]*?)\r?\n---\r?\n?", raw)
    if not m:
        return {}, raw
    meta = {}
    for line in m.group(1).splitlines():
        kv = re.match(r"^([A-Za-z0-9_]+):\s*(.*)$", line)
        if kv:
            meta[kv[1]] = kv[2].strip().strip('"').strip("'")
    return meta, raw[m.end():]

# ---------------------------------------------------------------- markdown → blocks
def parse_blocks(md):
    """Yield ('h', level, text) ('p', text) ('ul', item) ('ol', item) ('table', [[cells]], header) ('code', text) ('quote', text) ('hr',)"""
    lines = md.replace("\r\n", "\n").split("\n")
    i = 0
    n = len(lines)
    while i < n:
        line = lines[i]
        if re.match(r"^\s*```", line):
            buf = []; i += 1
            while i < n and not re.match(r"^\s*```", lines[i]):
                buf.append(lines[i]); i += 1
            i += 1
            yield ("code", "\n".join(buf)); continue
        if not line.strip():
            i += 1; continue
        if re.match(r"^\s*---+\s*$", line):
            yield ("hr",); i += 1; continue
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m:
            yield ("h", len(m.group(1)), m.group(2).strip()); i += 1; continue
        if re.match(r"^\s*>", line):
            buf = []
            while i < n and re.match(r"^\s*>", lines[i]):
                buf.append(re.sub(r"^\s*>\s?", "", lines[i])); i += 1
            yield ("quote", " ".join(x.strip() for x in buf if x.strip())); continue
        # table
        if "|" in line and i + 1 < n and re.match(r"^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$", lines[i + 1]):
            def cells(l):
                return [c.strip().replace("\\|", "|") for c in re.split(r"(?<!\\)\|", l.strip().strip("|"))]
            head = cells(line); i += 2
            rows = []
            while i < n and "|" in lines[i] and lines[i].strip():
                rows.append(cells(lines[i])); i += 1
            yield ("table", head, rows); continue
        m = re.match(r"^(\s*)([-*+]|\d+[.)])\s+(.*)$", line)
        if m:
            ordered = bool(re.match(r"\d", m.group(2)))
            yield ("ol" if ordered else "ul", m.group(3).strip()); i += 1; continue
        buf = [line]; i += 1
        while i < n and lines[i].strip() and not re.match(r"^(#{1,6}\s|```|\s*>|\s*---+\s*$)", lines[i]) \
                and not re.match(r"^(\s*)([-*+]|\d+[.)])\s+", lines[i]) \
                and not (lines[i].count("|") and i + 1 < n and re.match(r"^\s*\|?\s*:?-{2,}:?", lines[i + 1])):
            buf.append(lines[i]); i += 1
        yield ("p", " ".join(x.strip() for x in buf))

def inline_runs(text):
    """Split inline markdown into (text, bold, italic, code)."""
    # protect code spans
    parts = []
    for tok in re.split(r"(`[^`]+`)", text):
        if not tok:
            continue
        if tok.startswith("`") and tok.endswith("`"):
            parts.append((tok[1:-1], False, False, True)); continue
        # links: [txt](url) -> txt (url)
        tok = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", lambda m: f"{m.group(1)} ({m.group(2)})", tok)
        tok = re.sub(r"(https?://[^\s)]+)", r"\1", tok)
        # emphasis
        for seg in re.split(r"(\*\*[^*]+\*\*|\*[^*\n]+\*)", tok):
            if not seg:
                continue
            if seg.startswith("**") and seg.endswith("**") and len(seg) > 4:
                parts.append((seg[2:-2], True, False, False))
            elif seg.startswith("*") and seg.endswith("*") and len(seg) > 2:
                parts.append((seg[1:-1], False, True, False))
            else:
                parts.append((seg, False, False, False))
    return parts

# ---------------------------------------------------------------- DOCX
def build_docx(md_path, out_path, title, doc_id):
    from docx import Document
    from docx.shared import Pt, RGBColor, Cm, Inches
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.oxml.ns import qn
    from docx.oxml import OxmlElement

    BLUE = RGBColor(0x00, 0x79, 0xE3); DEEP = RGBColor(0x0A, 0x51, 0xAB)
    AMBER = RGBColor(0xC9, 0x6A, 0x00); INK = RGBColor(0x14, 0x18, 0x24)
    MUTED = RGBColor(0x59, 0x61, 0x75); WHITE = RGBColor(0xFF, 0xFF, 0xFF)

    raw = open(md_path, encoding="utf-8").read()
    meta, body = split_front_matter(raw)
    doc = Document()

    # page setup A4
    for s in doc.sections:
        s.page_width = Cm(21.0); s.page_height = Cm(29.7)
        s.left_margin = Cm(2.0); s.right_margin = Cm(2.0); s.top_margin = Cm(1.8); s.bottom_margin = Cm(1.8)

    styles = doc.styles
    normal = styles["Normal"]; normal.font.name = "Calibri"; normal.font.size = Pt(10.5); normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(6); normal.paragraph_format.line_spacing = 1.12

    def shade(cell, hex_fill):
        tcPr = cell._tc.get_or_add_tcPr()
        shd = OxmlElement("w:shd"); shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), hex_fill)
        tcPr.append(shd)

    def add_hyperlink_plain(par, text, url):
        # plain blue underlined text with hyperlink relationship
        part = par.part
        r_id = part.relate_to(url, "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink", is_external=True)
        hl = OxmlElement("w:hyperlink"); hl.set(qn("r:id"), r_id)
        new_run = OxmlElement("w:r"); rPr = OxmlElement("w:rPr")
        c = OxmlElement("w:color"); c.set(qn("w:val"), "0079E3"); rPr.append(c)
        u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); rPr.append(u)
        sz = OxmlElement("w:sz"); sz.set(qn("w:val"), "19"); rPr.append(sz)
        new_run.append(rPr); t = OxmlElement("w:t"); t.text = text; t.set(qn("xml:space"), "preserve"); new_run.append(t)
        hl.append(new_run); par._p.append(hl)

    def add_runs(par, text, base_size=10.5):
        # tokenize: links separately
        pos = 0
        for m in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+|mailto:[^)\s]+)\)", text):
            if m.start() > pos:
                _add_emph_runs(par, text[pos:m.start()], base_size)
            add_hyperlink_plain(par, m.group(1), m.group(2))
            pos = m.end()
        if pos < len(text):
            _add_emph_runs(par, text[pos:], base_size)

    def _add_emph_runs(par, text, base_size=10.5):
        for seg in re.split(r"(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)", text):
            if not seg:
                continue
            bold = italic = code = False
            if seg.startswith("**") and seg.endswith("**") and len(seg) > 4:
                seg = seg[2:-2]; bold = True
            elif seg.startswith("*") and seg.endswith("*") and len(seg) > 2:
                seg = seg[1:-1]; italic = True
            elif seg.startswith("`") and seg.endswith("`") and len(seg) > 2:
                seg = seg[1:-1]; code = True
            r = par.add_run(seg)
            r.font.size = Pt(base_size - (0.5 if code else 0))
            r.bold = bold; r.italic = italic
            if code:
                r.font.name = "Consolas"; r.font.color.rgb = DEEP
            else:
                r.font.color.rgb = INK
        return par

    # ---- cover page
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("IONITY"); r.font.size = Pt(44); r.font.bold = True; r.font.color.rgb = BLUE
    r2 = p.add_run(" GLOBAL"); r2.font.size = Pt(44); r2.font.bold = True; r2.font.color.rgb = AMBER
    p2 = doc.add_paragraph(); p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p2.add_run("BUSINESS CORE  ·  deck.ionity.co.za  ·  index.ionity.co.za"); r.font.size = Pt(11); r.font.bold = True; r.font.color.rgb = DEEP
    for _ in range(2):
        doc.add_paragraph()
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(title); r.font.size = Pt(24); r.font.bold = True; r.font.color.rgb = INK
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(f"Document ID: {doc_id}  ·  Version {meta.get('version', '1.0.0')}  ·  {meta.get('published', '2026-12-26')}  ·  Classification: {meta.get('classification', 'PUBLIC')}")
    r.font.size = Pt(9.5); r.font.color.rgb = MUTED
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Governance: Policy 986 AED v7.3.1  ·  License AED 900 / AED 990  ·  RULES 991")
    r.font.size = Pt(9.5); r.font.color.rgb = AMBER
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Author: Johan Wilhelm van Antwerp — Founder, Sole Director & Lead Systems Architect — ORCID 0009-0005-7181-0347")
    r.font.size = Pt(9.5); r.font.color.rgb = MUTED
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Ionity Global (Pty) Ltd — Reg. 2026/276325/07 — Centurion, Gauteng, South Africa — ai@ionity.today — +27 64 699 9877")
    r.font.size = Pt(9.5); r.font.color.rgb = MUTED
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("© 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — All Rights Reserved — TM")
    r.font.size = Pt(8.5); r.font.color.rgb = MUTED
    doc.add_page_break()

    # ---- body
    for blk in parse_blocks(body):
        kind = blk[0]
        if kind == "h":
            lvl, text = blk[1], blk[2]
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(14 if lvl <= 2 else 8)
            p.paragraph_format.space_after = Pt(4)
            r = p.add_run(text)
            if lvl == 1:
                r.font.size = Pt(20); r.font.bold = True; r.font.color.rgb = INK
            elif lvl == 2:
                r.font.size = Pt(15); r.font.bold = True; r.font.color.rgb = DEEP
                pPr = p._p.get_or_add_pPr(); bdr = OxmlElement("w:pBdr"); bottom = OxmlElement("w:bottom")
                bottom.set(qn("w:val"), "single"); bottom.set(qn("w:sz"), "12"); bottom.set(qn("w:space"), "2"); bottom.set(qn("w:color"), "0079E3")
                bdr.append(bottom); pPr.append(bdr)
            else:
                r.font.size = Pt(12); r.font.bold = True; r.font.color.rgb = BLUE
        elif kind == "p":
            add_runs(doc.add_paragraph(), blk[1])
        elif kind == "ul":
            p = doc.add_paragraph(style="List Bullet"); add_runs(p, blk[1])
        elif kind == "ol":
            p = doc.add_paragraph(style="List Number"); add_runs(p, blk[1])
        elif kind == "quote":
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.6)
            pPr = p._p.get_or_add_pPr(); bdr = OxmlElement("w:pBdr"); left = OxmlElement("w:left")
            left.set(qn("w:val"), "single"); left.set(qn("w:sz"), "24"); left.set(qn("w:space"), "8"); left.set(qn("w:color"), "FF9500")
            bdr.append(left); pPr.append(bdr)
            add_runs(p, blk[1])
            for run in p.runs:
                run.font.italic = True
        elif kind == "code":
            for line in blk[1].split("\n"):
                p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(0); p.paragraph_format.left_indent = Cm(0.3)
                r = p.add_run(line if line else " "); r.font.name = "Consolas"; r.font.size = Pt(8); r.font.color.rgb = DEEP
        elif kind == "table":
            head, rows = blk[1], blk[2]
            t = doc.add_table(rows=1, cols=len(head)); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for ci, hcell in enumerate(head):
                c = t.rows[0].cells[ci]; c.text = ""
                shade(c, "0079E3")
                p = c.paragraphs[0]; r = p.add_run(hcell); r.font.bold = True; r.font.size = Pt(9); r.font.color.rgb = WHITE
            for row in rows:
                cells = t.add_row().cells
                for ci in range(len(head)):
                    c = cells[ci]; c.text = ""
                    add_runs(c.paragraphs[0], (row[ci] if ci < len(row) else ""), base_size=9)
        elif kind == "hr":
            p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(2)
            pPr = p._p.get_or_add_pPr(); bdr = OxmlElement("w:pBdr"); bottom = OxmlElement("w:bottom")
            bottom.set(qn("w:val"), "single"); bottom.set(qn("w:sz"), "6"); bottom.set(qn("w:space"), "1"); bottom.set(qn("w:color"), "C9D4E5")
            bdr.append(bottom); pPr.append(bdr)

    # ---- footer
    for s in doc.sections:
        f = s.footer.paragraphs[0]; f.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = f.add_run(f"IONITY GLOBAL — BUSINESS CORE  ·  {doc_id}  ·  Policy 986 AED v7.3.1  ·  License AED 900 / AED 990  ·  RULES 991  ·  deck.ionity.co.za")
        r.font.size = Pt(7.5); r.font.color.rgb = MUTED

    doc.core_properties.title = title
    doc.core_properties.author = "Johan Wilhelm van Antwerp — Ionity Global (Pty) Ltd"
    doc.core_properties.subject = f"{doc_id} · Policy 986 AED v7.3.1"
    doc.core_properties.keywords = "Ionity Global, BUSINESS CORE, Cloud, AI, implementation, Policy 986 AED"
    doc.core_properties.comments = "Ionity Global (Pty) Ltd — BUSINESS CORE node — deck.ionity.co.za — indexed at index.ionity.co.za"
    doc.save(out_path)
    return out_path

# ---------------------------------------------------------------- PDF (Chrome headless)
PRINT_CSS = """
@page { size: A4; margin: 16mm 14mm 18mm 14mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Arial, sans-serif; color: #141824; font-size: 10.3pt; line-height: 1.45; margin: 0; }
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; page-break-after: always; }
.cover .ion { font-size: 54pt; font-weight: 800; color: #0079e3; letter-spacing: -1px; }
.cover .ion span { color: #ff9500; }
.cover .node { font-size: 10pt; font-weight: 700; color: #0a51ab; letter-spacing: .18em; margin-top: 6px; }
.cover h1 { font-size: 24pt; margin: 28px 0 8px; color: #141824; border: 0; padding: 0; }
.cover .meta { font-size: 9pt; color: #596175; margin: 2px 0; }
.cover .gov { font-size: 9pt; color: #c96a00; font-weight: 700; margin: 8px 0 2px; }
h1 { font-size: 20pt; margin: 22px 0 8px; }
h2 { font-size: 14.5pt; color: #0a51ab; margin: 18px 0 6px; padding-bottom: 3px; border-bottom: 1.5px solid #0079e3; page-break-after: avoid; }
h3 { font-size: 12pt; color: #0079e3; margin: 14px 0 4px; page-break-after: avoid; }
h4 { font-size: 10.5pt; color: #0079e3; margin: 12px 0 4px; }
p { margin: 5px 0; }
a { color: #0079e3; text-decoration: none; }
strong { color: #0a1628; }
code { font-family: Consolas, monospace; font-size: 8.8pt; background: #eef4fb; border: 1px solid #d6e4f5; border-radius: 3px; padding: 1px 4px; color: #0a51ab; }
pre { background: #f4f8fd; border: 1px solid #d6e4f5; border-radius: 6px; padding: 8px 10px; font-size: 8pt; overflow: hidden; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; }
pre code { border: 0; background: none; padding: 0; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 8.8pt; page-break-inside: auto; }
th { background: #0079e3; color: #fff; text-align: left; padding: 5px 6px; font-size: 8.4pt; }
td { border: 1px solid #c9d7ea; padding: 5px 6px; vertical-align: top; }
tr { page-break-inside: avoid; }
blockquote { margin: 8px 0; padding: 8px 12px; border-left: 4px solid #ff9500; background: #fff7ec; page-break-inside: avoid; }
blockquote p { margin: 0; }
hr { border: 0; border-top: 1px solid #c9d7ea; margin: 16px 0; }
.foot { position: fixed; bottom: 0; left: 0; right: 0; font-size: 7pt; color: #596175; text-align: center; border-top: 1px solid #c9d7ea; padding-top: 3px; }
"""

def md_to_pdf_body(body):
    out = []
    open_list = None
    for blk in parse_blocks(body):
        kind = blk[0]
        if kind != "ul" and kind != "ol" and open_list:
            out.append(f"</{open_list}>"); open_list = None
        if kind == "h":
            lvl = min(6, blk[1]); out.append(f"<h{lvl}>{inline_html(blk[2])}</h{lvl}>")
        elif kind == "p":
            out.append(f"<p>{inline_html(blk[1])}</p>")
        elif kind in ("ul", "ol"):
            if open_list != kind:
                if open_list:
                    out.append(f"</{open_list}>")
                out.append(f"<{kind}>"); open_list = kind
            out.append(f"<li>{inline_html(blk[1])}</li>")
        elif kind == "quote":
            out.append(f"<blockquote><p>{inline_html(blk[1])}</p></blockquote>")
        elif kind == "code":
            out.append(f"<pre><code>{H.escape(blk[1])}</code></pre>")
        elif kind == "hr":
            out.append("<hr />")
        elif kind == "table":
            head, rows = blk[1], blk[2]
            out.append("<table><thead><tr>" + "".join(f"<th>{inline_html(c)}</th>" for c in head) + "</tr></thead><tbody>")
            for r in rows:
                out.append("<tr>" + "".join(f"<td>{inline_html(r[ci] if ci < len(r) else '')}</td>" for ci in range(len(head))) + "</tr>")
            out.append("</tbody></table>")
    if open_list:
        out.append(f"</{open_list}>")
    return "\n".join(out)

def inline_html(text):
    t = H.escape(text)
    codes = []
    t = re.sub(r"`([^`]+)`", lambda m: codes.append(f"<code>{m.group(1)}</code>") or f"\u0000{len(codes)-1}\u0000", t)
    def link(m):
        txt, url = m.group(1), m.group(2).replace("&amp;", "&")
        return f'<a href="{H.escape(url, quote=True)}">{txt}</a>'
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+|mailto:[^)\s]+)\)", link, t)
    t = re.sub(r"(^|[\s(])(https?://[^\s<)\"]+[^\s<).,;:\"])", lambda m: f'{m.group(1)}<a href="{m.group(2)}">{m.group(2)}</a>', t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(^|[^*])\*([^*\n]+)\*", r"\1<em>\2</em>", t)
    for i, c in enumerate(codes):
        t = t.replace(f"\u0000{i}\u0000", c)
    return t

def build_pdf(md_path, out_path, title, doc_id):
    raw = open(md_path, encoding="utf-8").read()
    meta, body = split_front_matter(raw)
    html = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{H.escape(title)}</title>
<style>{PRINT_CSS}</style></head><body>
<div class="cover">
  <div class="ion">IONITY <span>GLOBAL</span></div>
  <div class="node">BUSINESS CORE · deck.ionity.co.za · index.ionity.co.za</div>
  <h1>{H.escape(title)}</h1>
  <div class="meta">Document ID: {doc_id} · Version {meta.get('version','1.0.0')} · {meta.get('published','2026-12-26')} · Classification: {meta.get('classification','PUBLIC')}</div>
  <div class="gov">Governance: Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991</div>
  <div class="meta">Author: Johan Wilhelm van Antwerp — Founder, Sole Director &amp; Lead Systems Architect — ORCID 0009-0005-7181-0347</div>
  <div class="meta">Ionity Global (Pty) Ltd — Reg. 2026/276325/07 — Centurion, Gauteng, South Africa — ai@ionity.today — +27 64 699 9877</div>
  <div class="meta">© 2018–2026 Antwerp Designs | Ionity Global (Pty) Ltd — All Rights Reserved — TM</div>
</div>
{md_to_pdf_body(body)}
<div class="foot">IONITY GLOBAL — BUSINESS CORE · {doc_id} · Policy 986 AED v7.3.1 · License AED 900 / AED 990 · RULES 991 · deck.ionity.co.za</div>
</body></html>"""
    tmp_html = os.path.join(tempfile.gettempdir(), "ionity_deck_" + doc_id + ".html")
    open(tmp_html, "w", encoding="utf-8").write(html)
    chrome = None
    for cand in (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"):
        if os.path.exists(cand):
            chrome = cand; break
    if not chrome:
        raise RuntimeError("Chrome/Edge not found for PDF printing")
    url = "file:///" + tmp_html.replace("\\", "/")
    prof = os.path.join(tempfile.gettempdir(), "ionity_pdf_profile")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={prof}",
                    "--no-pdf-header-footer", f"--print-to-pdf={out_path}", url], check=True, timeout=180,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return out_path

PDF_NAMES = {
    "01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.md": "01_IONITY_GLOBAL_BUSINESS_OVERVIEW_2026.pdf",
    "02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.md": "02_CLOUD_AI_IMPLEMENTATION_BLUEPRINT_2026.pdf",
    "03_GITHUB_DELIVERY_AND_HOSTING_README.md": "03_GITHUB_DELIVERY_AND_HOSTING_README.pdf",
}

if __name__ == "__main__":
    for fname, doc_id, title in DOCS:
        src = os.path.join(SRC, fname)
        docx_out = os.path.join(DIST, fname[:-3] + ".docx")
        build_docx(src, docx_out, title, doc_id)
        pdf_out = os.path.join(DIST, PDF_NAMES[fname])
        build_pdf(src, pdf_out, title, doc_id)
        shutil.copyfile(docx_out, os.path.join(DOCS_OUT, os.path.basename(docx_out)))
        shutil.copyfile(pdf_out, os.path.join(DOCS_OUT, os.path.basename(pdf_out)))
        print("built", os.path.basename(docx_out), os.path.getsize(docx_out), "|", os.path.basename(pdf_out), os.path.getsize(pdf_out))
