#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
scripts/experimental/eprx/extract_half_year.py
EPRX の「年度上期の取引実績について」の PDF から、需給調整市場 6 商品の月ごとの値を抽出する（2026年度上期の値の便・2026-12-24）。

取り出す表（どれも 4月〜3月の列に、上期の 6 か月だけ数字が入っている。残りは「ー」）
----------------------------------------------------------------------------
  1. 「取引実績（落札量、不足量等）の推移」のページの不足率の表 … 当年度の行（月ごと・年間の列＝上期の合計の率）
  2. 「平均落札単価の推移（日平均）」のページの表 … 当年度の行（全部の電源の月ごとの平均・年平均の列＝上期の平均）
  3. 「電源種別別の平均落札単価」のページの表 … 火力・水力・揚水（合算）・蓄電池・VPP の月ごとの平均
  4. 「電源種別別にみる約定量の割合」のページ … 円グラフの数字（表ではないので、下の VOLUME に目で読んで書き写す。
     5 商品とも、電源の合計がグラフの下の「合計」と丸めの範囲で一致することをこのスクリプトが確かめる）

設計上の約束（extract_monthly_battery.py・extract_monthly_shortage.py と同じ）
----------------------------------------------------------------------------
  - どの PDF の何ページ・どの見出しから取ったかと、PDF の sha256 を JSON に残す。
  - 「ー」（落札なし）は null。0 円ではない。
  - 検査はここではしない。scripts/verify-eprx-monthly.ts の軸7 が、蓄電池・全部の電源の 72 セルを EIC カタログの月次と突き合わせる。

通年の資料（次の年の 6 月ごろ）が出たら、この JSON は使わずに、通年の年度として足し直す。

実行方法
--------
  1) PDF を取得（https://www.eprx.or.jp/information/summary.php の一覧から）
  2) pip install pdfplumber
  3) python scripts/experimental/eprx/extract_half_year.py <pdf> --fy 2026
"""
from __future__ import annotations

import argparse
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
PRODUCTS = [
    ("一次調整力", "primary"),
    ("二次調整力①", "secondary-1"),
    ("二次調整力②", "secondary-2"),
    ("三次調整力①", "tertiary-1"),
    ("三次調整力②", "tertiary-2"),
    ("複合市場商品", "composite"),
]
MONTHS = ["4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月", "1月", "2月", "3月"]
HALF = MONTHS[:6]
DASH = "ー"

# 「電源種別別にみる約定量の割合」のページの数字（億ΔkW・h・4〜9月の合計）。グラフなので目で読んで転記した。
# 複合商品は独立したグラフが無く、構成する各商品に振り分けて表示されている（資料の注記）。
VOLUME = {
    2026: {
        "pdf_page": 56,
        "page_heading": "2-7．電源種別別にみる約定量の割合 56",
        "unit": "億ΔkW・h",
        "products": {
            "primary": {"thermal": 35.81, "hydro_pumped": 4.36, "battery": 13.33, "vpp": 0.25, "total": 53.74},
            "secondary-1": {"thermal": 44.44, "hydro_pumped": 5.44, "battery": 0.86, "vpp": None, "total": 50.74},
            "secondary-2": {"thermal": 77.72, "hydro_pumped": 18.39, "battery": 0.76, "vpp": 0.004, "total": 96.87},
            "tertiary-1": {"thermal": 112.65, "hydro_pumped": 21.62, "battery": 0.80, "vpp": 0.004, "total": 135.06},
            "tertiary-2": {"thermal": 13.35, "hydro_pumped": 8.10, "battery": 0.08, "vpp": 0.08, "total": 21.61},
        },
    },
}


def product_of(heading: str) -> str | None:
    for ja, key in sorted(PRODUCTS, key=lambda x: -len(x[0])):
        if ja in heading:
            return key
    return None


def num(s: str) -> float | None:
    return None if s == DASH else float(s)


def half_only(cells: list[str], where: str) -> dict[str, float | None]:
    """12 か月ぶんのセルのうち上期の 6 つを返す。下期に数字があれば止める（通年の資料を渡している）。"""
    if len(cells) != 12:
        raise SystemExit(f"[中止] {where}: 月のセルが {len(cells)} 個")
    if any(c != DASH for c in cells[6:]):
        raise SystemExit(f"[中止] {where}: 下期に数字がある（上期の資料ではない）: {cells}")
    return {m: num(c) for m, c in zip(HALF, cells[:6])}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--fy", type=int, required=True)
    ap.add_argument("--published", default="2026年12月10日")
    ap.add_argument("--revised", default="2026年12月23日")
    a = ap.parse_args()
    path = Path(a.pdf)
    fy_row = re.compile(rf"^{a.fy}年度\s+(.+)$")
    products: dict[str, dict] = {k: {"product_ja": ja} for ja, k in PRODUCTS}
    with pdfplumber.open(str(path)) as pdf:
        cover = (pdf.pages[0].extract_text() or "") + (pdf.pages[1].extract_text() or "")
        for pno, page in enumerate(pdf.pages, 1):
            lines = [l.strip() for l in (page.extract_text() or "").split("\n")]
            if not lines:
                continue
            heading = lines[0]
            key = product_of(heading)
            if key is None:
                continue
            p = products[key]

            def fy_cells() -> tuple[dict[str, float | None], float]:
                rows = [m.group(1).split() for l in lines if (m := fy_row.match(l))]
                rows = [r for r in rows if len(r) == 13]
                if len(rows) != 1:
                    raise SystemExit(f"[中止] p{pno} {heading}: {a.fy}年度の行が {len(rows)} 行")
                return half_only(rows[0][:12], f"p{pno} {heading}"), float(rows[0][12])

            if key == "tertiary-2" and "落札単価の分布" in heading:
                # 「50円…を超過した 0.3％程度の落札量が全調達費用の33％程度を占めている」
                m = re.search(r"([\d.]+)％程度の落札量が全調達費用の([\d.]+)％程度", "".join(lines))
                if not m:
                    raise SystemExit(f"[中止] p{pno} {heading}: 50円を超えた量と費用の割合が読めない")
                p["over_50yen"] = {"pdf_page": pno, "volume_pct": float(m.group(1)), "cost_pct": float(m.group(2))}
            elif "取引実績（落札量、不足量等）の推移" in heading:
                months, total = fy_cells()
                p["shortage"] = {"pdf_page": pno, "page_heading": heading, "months": months, "half": total}
            elif "平均落札単価の推移（日平均）" in heading:
                months, total = fy_cells()
                p["all"] = {"pdf_page": pno, "page_heading": heading, "months": months, "half": total}
            elif "電源種別別の平均落札単価" in heading:
                # 「火」の字は PDF の文字コードから取れない（「力」だけが残る）ので、行の先頭の形で見分ける
                kinds = {"thermal": r"^(?:火\s*)?力\s", "hydro_pumped": r"^水力・揚水\s", "battery": r"^蓄電池\s", "vpp": r"^VPP\(DR等\)\s"}
                src: dict[str, dict] = {}
                for kind, pat in kinds.items():
                    rows = [re.sub(pat, "", l).split() for l in lines if re.match(pat, l)]
                    rows = [r for r in rows if len(r) == 12 and all(re.fullmatch(r"\d+\.\d+|ー", c) for c in r)]
                    if len(rows) != 1:
                        raise SystemExit(f"[中止] p{pno} {heading}: {kind} の行が {len(rows)} 行")
                    src[kind] = half_only(rows[0], f"p{pno} {heading} {kind}")
                p["by_source"] = {"pdf_page": pno, "page_heading": heading, "months": src}
    for ja, key in PRODUCTS:
        for part in ("shortage", "all", "by_source"):
            if part not in products[key]:
                raise SystemExit(f"[中止] {ja}: {part} の表が見つからない")
    if "over_50yen" not in products["tertiary-2"]:
        raise SystemExit("[中止] 三次調整力②の 50円を超えた量と費用の割合が見つからない")
    if a.published not in cover or (a.revised and a.revised not in cover):
        raise SystemExit(f"[中止] 表紙・2 ページ目に公表日か修正日が見当たらない: {a.published}・{a.revised}")
    volume = VOLUME.get(a.fy)
    if volume is None:
        raise SystemExit(f"[中止] {a.fy} 年度の約定量の割合（VOLUME）が無い。グラフの数字を書き写す")
    for k, v in volume["products"].items():
        total = sum(x for kk, x in v.items() if kk != "total" and x is not None)
        if abs(total - v["total"]) > 0.021:
            raise SystemExit(f"[中止] 約定量 {k}: 電源の合計 {total:.3f} ≠ 資料の合計 {v['total']}")
    h = hashlib.sha256(path.read_bytes()).hexdigest()
    out = {
        "_meta": {
            "description": f"EPRX 需給調整市場 6 商品の {a.fy} 年度上期（4〜9月）の月ごとの値（平均落札単価＝全部の電源・電源種別別、不足率）",
            "unit_price": "円/ΔkW・30分",
            "unit_shortage": "%",
            "source_name": "一般社団法人 電力需給調整力取引所（EPRX）「取引実績の取りまとめ結果」",
            "source_top": "https://www.eprx.or.jp/",
            "source_index": "https://www.eprx.or.jp/information/summary.php",
            "generated_by": "scripts/experimental/eprx/extract_half_year.py",
            "null_means": "落札なし（PDF 上は「ー」）。平均には含めない。",
            "half_means": "all.half＝表の「年平均」の列、shortage.half＝表の「年間」の列（どちらも公表の時点で 4〜9月ぶん・EPRX の値）。電源種別別の上期の平均は PDF に無いので、画面では月の値の単純平均を当サイトが計算する。",
            "verified_by": "npm run verify:eprx-monthly の軸7（蓄電池・全部の電源の 72 セル＝EIC カタログの月次）",
            "license_note": "EPRX「サイトのご利用にあたって」４．著作権等について に従い、出典と、編集・加工等を行った旨（PDF からの転記と平均の計算）を記載して利用。リンクは同３．リンクについて に従いトップページ。",
            "retire_when": "通年の資料（翌年6月ごろ）が出たら、通年の年度として足し直して、この JSON は使うのをやめる",
        },
        "fiscal_year": f"FY{a.fy}",
        "months": HALF,
        "document": {
            "title": f"{a.fy}年度上期の取引実績について",
            "published": a.published,
            "revised": a.revised,
            "published_url": f"https://www.eprx.or.jp/information/summary_{a.fy}.pdf",
            "sha256": h,
        },
        "products": products,
        "volume": volume,
    }
    dst = REPO_ROOT / "src" / "data" / f"eprx-{a.fy}h1.json"
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"書いた: {dst.relative_to(REPO_ROOT)}  sha256(pdf)={h[:16]}")


if __name__ == "__main__":
    main()
