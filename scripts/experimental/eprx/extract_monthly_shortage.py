#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
scripts/experimental/eprx/extract_monthly_shortage.py
EPRX 年次取りまとめ PDF から「需給調整市場 6 商品 × 月次の不足率」を抽出する（指標の読み方便・2026-12-19）。

なぜ必要か
----------
EIC カタログ（src/data/eic/balancing-shortage-*.json）は **年次しか持たない**（frequency: annual・FY2024／FY2025 の 2 点）。
年報の各商品の「取引実績（落札量、不足量等）の推移」のページには、月ごとの不足率の表
（＜不足率＝調達不足量 / 募集量＞・単位［％］・4月〜3月と年間）が、当年度と前年度の 2 行で載っている。
/tracker/imbalance の不足率を年次から月次に細かくするため、この表を転記する。

設計上の約束（extract_monthly_battery.py と同じ）
------------------------------------------------
1. 出力 JSON には **どの PDF の何ページ・どの見出しから取ったか** と PDF の sha256 を記録する。
2. 年度の 2 行（当年度・前年度）は **同じ PDF の同じ表** から取る（定義の注記がそろう）。
   FY2024 の PDF の表は整数・注記が「ブロック毎に0%を下限として算出」で、FY2025 の PDF の前年度の行（小数 1 位・
   「過剰落札分を除外して算出」）と算出の注記が違う。混ぜない。
3. 年間の値の検査（＝カタログの年次値と一致するか）はこのスクリプトでは行わない。
   scripts/verify-eprx-shortage.ts（prebuild で毎回実行）に持たせる（生成と検査を分ける）。

実行方法（手動・年 1 回程度）
---------------------------
  1) PDF を取得（https://www.eprx.or.jp/information/summary.php の一覧から）
       curl -o /tmp/summary_2025.pdf https://www.eprx.or.jp/information/summary_2025.pdf
  2) pip install pdfplumber
  3) python scripts/experimental/eprx/extract_monthly_shortage.py /tmp/summary_2025.pdf
  4) 出力された src/data/eprx-monthly-shortage.json を commit し、npm run verify:eprx-shortage が PASS することを確認する。

★Windows で実行するときは PYTHONIOENCODING=utf-8 を付ける（cp932 のままだと日本語の出力で落ちる）。
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

try:
    import pdfplumber
except ImportError:  # pragma: no cover
    sys.exit("pdfplumber が要ります: pip install pdfplumber")

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_PATH = REPO_ROOT / "src" / "data" / "eprx-monthly-shortage.json"

# PDF 見出しの商品名 → カタログ系列の product key（extract_monthly_battery.py と同じ並び・長い方から判定）
PRODUCTS: list[tuple[str, str]] = [
    ("一次調整力", "primary"),
    ("二次調整力①", "secondary-1"),
    ("二次調整力②", "secondary-2"),
    ("三次調整力①", "tertiary-1"),
    ("三次調整力②", "tertiary-2"),
    ("複合商品", "composite"),
]
PRODUCTS_BY_LEN = sorted(PRODUCTS, key=lambda x: -len(x[0]))

# 公表元の URL（出典欄にはこちらを出す。手元の作業ファイル名は出さない）
PUBLISHED_PDF = "https://www.eprx.or.jp/information/summary_2025.pdf"
SOURCE_PAGE = "https://www.eprx.or.jp/information/summary.php"

MONTH_ORDER = ["4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月", "1月", "2月", "3月"]
TABLE_MARK = "＜不足率＝調達不足量 / 募集量＞"
HEADING_RE = re.compile(r"取引実績（落札量、不足量等）の推移")
ROW_RE = re.compile(r"^(20\d\d)年度\s+((?:-?\d+(?:\.\d+)?\s+){12}-?\d+(?:\.\d+)?)\s*$")
NOTE_RE = re.compile(r"※不足率の算出は[^\n]+")


def product_of(heading: str) -> str | None:
    for ja, key in PRODUCTS_BY_LEN:
        if ja in heading:
            return key
    return None


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def extract(pdf_path: Path) -> dict:
    products: dict[str, dict] = {}
    with pdfplumber.open(str(pdf_path)) as pdf:
        for pno, page in enumerate(pdf.pages, 1):
            text = page.extract_text() or ""
            if TABLE_MARK not in text:
                continue
            heading = text.split("\n")[0].strip()
            if not HEADING_RE.search(heading):
                continue
            key = product_of(heading)
            if key is None:
                continue
            header = next((l for l in text.split("\n") if all(m in l for m in MONTH_ORDER) and "年間" in l), None)
            if header is None:
                raise SystemExit(f"[中止] p{pno} {heading} に月の見出し（4月〜3月・年間）の行が無い")
            cols = re.findall(r"\d+月|年間", header)
            if cols != MONTH_ORDER + ["年間"]:
                raise SystemExit(f"[中止] p{pno} {heading} の列の並びが想定と違う: {cols}")
            years: dict[str, dict] = {}
            for line in text.split("\n"):
                m = ROW_RE.match(line.strip())
                if not m:
                    continue
                nums = [float(x) for x in m.group(2).split()]
                fy = f"FY{m.group(1)}"
                if fy in years:
                    raise SystemExit(f"[中止] p{pno} {heading} に {fy} の行が 2 つある")
                years[fy] = {"months": dict(zip(MONTH_ORDER, nums[:12])), "annual": nums[12]}
            if set(years) != {"FY2024", "FY2025"}:
                raise SystemExit(f"[中止] p{pno} {heading} の年度の行が想定と違う: {sorted(years)}")
            note = NOTE_RE.search(text)
            if key in products:
                raise SystemExit(f"[中止] 商品 {key} の不足率の表が複数ページで見つかった（p{pno}）")
            products[key] = {
                "product_ja": next(ja for ja, k in PRODUCTS if k == key),
                "catalog_series": f"balancing-shortage-{key}",
                "pdf_page": pno,
                "page_heading": heading,
                "note": note.group(0) if note else None,
                "years": years,
            }
    missing = [k for _, k in PRODUCTS if k not in products]
    if missing:
        raise SystemExit(f"[中止] {pdf_path.name} で見つからなかった商品: {missing}")
    return products


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if len(args) != 1:
        sys.exit(__doc__)
    path = Path(args[0])
    if not path.exists():
        sys.exit(f"[中止] PDF が無い: {path}")
    products = extract(path)
    for key, p in products.items():
        print(f"    {p['product_ja']:<8} p{p['pdf_page']:<3} FY2024 年間 {p['years']['FY2024']['annual']:>5} ／ FY2025 年間 {p['years']['FY2025']['annual']:>5}")
    out = {
        "_meta": {
            "description": "EPRX 需給調整市場 6 商品の月次の不足率（年報の各商品の「取引実績（落札量、不足量等）の推移」のページの表の転記）",
            "unit": "%",
            "definition": "不足率＝調達不足量 / 募集量（年報の表の見出しのまま）",
            "source_name": "一般社団法人 電力需給調整力取引所（EPRX）「取引実績の取りまとめ結果」",
            "source_top": "https://www.eprx.or.jp/",
            "source_index": SOURCE_PAGE,
            "generated_by": "scripts/experimental/eprx/extract_monthly_shortage.py",
            "years_from_one_pdf": "FY2024・FY2025 とも 2025 年度版の PDF の同じ表から（算出の注記をそろえる）",
            "verified_by": "npm run verify:eprx-shortage（6 商品 × 2 年度 × 12 か月がそろう・年間の値＝カタログの年次値）",
            "license_note": "EPRX「サイトのご利用にあたって」４．著作権等について に従い、出典と、編集・加工等を行った旨（PDF からの転記）を記載して利用。リンクは同３．リンクについて に従いトップページ。",
        },
        "pdf": {
            "published_file_name": PUBLISHED_PDF.rsplit("/", 1)[-1],
            "published_url": PUBLISHED_PDF,
            "local_file_name": path.name,
            "sha256": sha256_of(path),
            "source_page": SOURCE_PAGE,
        },
        "products": products,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[write] {OUT_PATH}")


if __name__ == "__main__":
    main()
