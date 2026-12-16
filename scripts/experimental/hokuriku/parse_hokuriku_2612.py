# -*- coding: utf-8 -*-
"""
北陸電力送配電 予想潮流・空容量CSV（2026年11月13日更新版）dry-run 差分レポート

依頼 CA（2026-12-16）。**microCMS への書込は一切行わない（GET は fetch_baseline.py のみ）**。
8/16 の本実行（e32caaa＋e2e5945）の parse_hokuriku_csv.py を写し、版の定数・出力先を置き換えた。
読み方（16 列・cp932・未算定・N-1・出力制御）と突合の規則（変電所No → slug rkd-{地域}-{no小文字4桁}）は同じ。

8/16 から足したもの:
  - ファイル名の版（_202611_05）を固定しない（csv_2612 にある `sys_capa_{系統}_tr_*.csv` を読む）・見出しの行が 8/16 と同じかの検査
  - external_id（rikuden_{系統}_{No}）と名称＋電圧面でも 1 対 1 に取れるかの検査
  - 同一No.の名称変更・差し替え疑い・非公開⇄実名・電圧の変化の区分
  - N-1 の三値の遷移（8/16 の CSV と今回の CSV の原文で、可／不可／未算定〔「-」〕／空欄 を潰さずに数える）
  - 平常時出力制御の可能性の 2 通りの読み（既定は選ばない）・文字の欄（当該・上位系・備考）の件数（数だけ）
  - 公表側の列ごとの変化（8/16 の CSV → 今回）・8/16 の裁定を当てたときの見込み件数（計画ファイルは書かない）
  - 重複除去の同名判定に電圧面を含める（関西 北大阪AB/BB の前例）・名称非公開の行は同名判定しない（#111）

2026-12-16（CA 本実行便・_QUEUE 200 行）: --emit-plan を足した（下の emit_plan・12/16 の裁定 1〜3）。
  python -I -B -X utf8 scripts/experimental/hokuriku/parse_hokuriku_2612.py --emit-plan --fetched-on 2026-12-16 \\
      --baseline <書込直前の GET> --out-json <scratchpad> --out-md <scratchpad> --n1-out <scratchpad> \\
      --plan-out scripts/experimental/hokuriku/update_plan_202611.json
  12/16 の dry-run の記録（reports/grid-hokuriku-dryrun-2026-12-16.*・_common/n1_undetermined_hokuriku_2612.json）は上書きしない（出力先を変える）。
"""
import argparse, csv, io, json, re, sys, unicodedata
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "_common"))
from series_dedup import apply_series_dedup, summarize  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SRC = HERE / "csv_2612"
PREV_SRC = HERE / "csv_2608"
BASELINE = HERE / "baseline_live_2612.json"
OUT_JSON = Path("reports/grid-hokuriku-dryrun-2026-12-16.json")
OUT_MD = Path("reports/grid-hokuriku-dryrun-2026-12-16.md")
N1_OUT = HERE.parent / "_common" / "n1_undetermined_hokuriku_2612.json"
N1_STATUS = Path("src/data/n1-status.json")
SOURCE_BASE = "https://www.rikuden.co.jp/nw_notification/attach"

# 系統キー → (地域slug, 県名)。external_id は `rikuden_{系統}_{No}`（8/16 と同じ）
GROUPS = {"kikan01": ("kikan", None), "local01": ("toyama", "富山県"),
          "local02": ("ishikawa", "石川県"), "local03": ("fukui", "福井県")}
EXPECTED_HEADER = [
    "変電所No", "変電所名", "電圧(一次)（kV）", "電圧(二次)（kV）", "台数", "設備容量(100%×台数)[MW]",
    "運用容量値[MW]", "運用容量制約要因", "予想潮流[MW]", "空き容量[MW]", "N-1電制適用可否",
    "N-1電制適用可能量[MW]", "平常時出力制御の可能性", "平常時出力制御が必要となりうる設備－当該設備",
    "平常時出力制御が必要となりうる設備－上位系設備", "備考"]
COL = dict(no=0, name=1, kv1=2, kv2=3, units=4, cap_total=5, cap_op=6, constraint=7,
           flow=8, avail=9, n1=10, n1_mw=11, oc=12, oc_self=13, oc_upper=14, notes=15)
ID_RE = re.compile(r"^[A-Z]{3}\d{3}$")
DASH = ("-", "－", "", "ー", "—", "―", "‐", "−")
NUMS = ["cap_avail_mw", "cap_operational_mw", "forecast_flow_mw", "capacity_total_mw", "n1_capacity_mw", "units"]
LABEL = {"cap_avail_mw": "空き容量", "cap_operational_mw": "運用容量", "forecast_flow_mw": "予想潮流",
         "capacity_total_mw": "設備容量", "n1_capacity_mw": "N-1電制適用可能量", "units": "台数"}


def read_csv_bytes(b: bytes):
    """encoding は必ず実測。errors='ignore'/'replace' は使わない"""
    for enc in ("utf-8-sig", "cp932"):
        try:
            return b.decode(enc, errors="strict"), enc
        except UnicodeDecodeError:
            continue
    raise SystemExit("encoding 判定不能：レポートに記載して停止")


def clean(v):
    """未算定（ハイフン類）→ None。★全角スペースは保持する（「北金沢　77/6kV」）"""
    if v is None:
        return None
    v = str(v).strip()
    return None if v in DASH else v


def to_float(v):
    v = clean(v)
    if v is None:
        return None
    v = v.replace(",", "").replace("，", "").replace("　", "").replace(" ", "")
    try:
        return float(v)
    except ValueError:
        return None


def to_int(v):
    f = to_float(v)
    return int(f) if f is not None else None


def parse_n1(v):
    """「可」→True /「不可　#4」→False / 「-」・空欄→None（未算定）"""
    v = clean(v)
    if v is None:
        return None
    v = v.replace("　", " ").strip()
    if v.startswith("可"):
        return True
    if v.startswith("不可"):
        return False
    return None


def n1_tri(raw):
    """三値＋空欄（原文で区別）: 可 / 不可 / 未算定（-）/ 空欄"""
    s = (raw or "").strip()
    if s == "":
        return "空欄"
    if s in DASH:
        return "未算定"
    if s.startswith("可"):
        return "可"
    if s.startswith("不可"):
        return "不可"
    return "その他:" + s


def parse_oc(v):
    v = clean(v)
    if v is None:
        return None
    if "有" in v:
        return "有り"
    if "な" in v or "無" in v:
        return "なし"
    return None


def tnorm(v):
    """文字の欄の比べ方: NFKC → 空白（改行を含む）を全部除く → ダッシュだけの値は空（九州 11/17・北海道 12/16 と同じ）"""
    s = re.sub(r"\s", "", unicodedata.normalize("NFKC", v or ""))
    return "" if s in ("", "-", "―", "ー", "‐", "−") else s


def meta_to_iso(meta):
    m = re.search(r"(\d{4})年(\d+)月(\d+)日", meta or "")
    return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else None


def slug_of(no, region):
    m = re.match(r"^([A-Z]{3})(\d+)$", no)
    return f"rkd-{region}-{m.group(1).lower()}{int(m.group(2)):04d}"


def num_eq(a, b):
    if a is None or b is None:
        return a is None and b is None
    return abs(float(a) - float(b)) < 1e-9


def face(kv1, kv2):
    def n(v):
        return "-" if v is None else f"{float(v):g}"
    return f"{n(kv1)}/{n(kv2)}"


def load_rows(src: Path):
    files, rows, headers = [], [], {}
    for grp, (region, pref) in GROUPS.items():
        cands = sorted(src.glob(f"sys_capa_{grp}_tr_*.csv"))
        if len(cands) != 1:
            raise SystemExit(f"{src} に {grp} の変圧器 CSV が {len(cands)} 本（1 本のはず）")
        p = cands[0]
        raw = p.read_bytes()
        txt, enc = read_csv_bytes(raw)
        data = list(csv.reader(io.StringIO(txt)))
        meta = clean(data[0][0]) if data else None
        headers[p.name] = [c.replace("\n", " ").strip() for c in data[1]] if len(data) > 1 else []
        cnt, skipped = 0, []
        for r in data[2:]:
            if not r:
                continue
            no = clean(r[COL["no"]]) or ""
            if not ID_RE.match(no):          # ホワイトリスト（#120）
                if any((c or "").strip() for c in r):
                    skipped.append(r[:3])
                continue
            ext = f"rikuden_{grp}_{no}"
            nm = clean(r[COL["name"]])
            rows.append({
                "group": grp, "region": region, "prefecture": pref, "no": no,
                "slug": slug_of(no, region), "external_id": ext,
                "name": nm if nm else f"(名称非公開) {ext}", "name_disclosed": bool(nm),
                "dedup_name": (f"{nm}|{face(to_float(r[COL['kv1']]), to_float(r[COL['kv2']]))}" if nm else None),
                "voltage_primary_kv": to_float(r[COL["kv1"]]),
                "voltage_secondary_kv": to_float(r[COL["kv2"]]),
                "units": to_int(r[COL["units"]]),
                "capacity_total_mw": to_float(r[COL["cap_total"]]),
                "cap_operational_mw": to_float(r[COL["cap_op"]]),
                "op_constraint": clean(r[COL["constraint"]]),
                "forecast_flow_mw": to_float(r[COL["flow"]]),
                "cap_avail_mw": to_float(r[COL["avail"]]),
                "n1_eligible": parse_n1(r[COL["n1"]]), "n1_raw": r[COL["n1"]],
                "n1_capacity_mw": to_float(r[COL["n1_mw"]]),
                "oc_possibility": parse_oc(r[COL["oc"]]), "oc_raw": r[COL["oc"]],
                "text_self": r[COL["oc_self"]], "text_upper": r[COL["oc_upper"]], "text_notes": r[COL["notes"]],
                "src_file": p.name, "src_meta": meta,
            })
            cnt += 1
        files.append({"file": p.name, "bytes": len(raw), "encoding": enc, "group": grp, "region": region,
                      "meta_row": meta, "data_rows": cnt, "skipped_rows": skipped})
    return files, rows, headers


def _count(it):
    d = {}
    for x in it:
        d[str(x)] = d.get(str(x), 0) + 1
    return dict(sorted(d.items(), key=lambda kv: -kv[1]))


def main():
    global SRC, BASELINE, OUT_JSON, OUT_MD, N1_OUT
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--emit-plan", action="store_true")
    ap.add_argument("--src", default=str(SRC))
    ap.add_argument("--baseline", default=str(BASELINE))
    ap.add_argument("--out-json", default=str(OUT_JSON))
    ap.add_argument("--out-md", default=str(OUT_MD))
    ap.add_argument("--n1-out", default=str(N1_OUT))
    ap.add_argument("--plan-out", default="")
    ap.add_argument("--fetched-on", default="")
    ap.add_argument("--no-expect", action="store_true",
                    help="--emit-plan で想定の外を止めずに一覧にする（計画は scratchpad へ・本実行には使わない）")
    args = ap.parse_args()
    if args.emit_plan:
        if not (args.fetched_on and args.plan_out):
            raise SystemExit("--emit-plan には --fetched-on と --plan-out が必要")
        if {args.out_json, args.out_md, args.n1_out} & {str(OUT_JSON), str(OUT_MD), str(N1_OUT)}:
            raise SystemExit("--emit-plan では dry-run の記録（12/16）を上書きしない: --out-json・--out-md・--n1-out を別の場所に")
    SRC, BASELINE = Path(args.src), Path(args.baseline)
    OUT_JSON, OUT_MD, N1_OUT = Path(args.out_json), Path(args.out_md), Path(args.n1_out)
    R = {"generated": date.today().isoformat(), "warnings": [], "requires_judgement": []}

    files, raw_rows, headers = load_rows(SRC)
    R["files"] = files
    bad = {f: h for f, h in headers.items() if h != EXPECTED_HEADER}
    R["header"] = {"checked": len(headers), "mismatch": bad}
    if bad:
        R["requires_judgement"].append(f"見出しの行が 8/16 と違うファイル {len(bad)} 本 → 止める")
    R["versions"] = _count(f"{meta_to_iso(f['meta_row'])}（{f['meta_row']}）" for f in files)
    R["skipped_rows"] = [(f["file"], s) for f in files for s in f["skipped_rows"]]
    print(f"=== 1. CSV {len(files)} 本・行 {len(raw_rows)}・版 {R['versions']}・encoding {_count(f['encoding'] for f in files)}")

    base = json.loads(BASELINE.read_text(encoding="utf-8"))
    for b in base:
        for k in NUMS + ["voltage_primary_kv", "voltage_secondary_kv"]:
            b.setdefault(k, None)
        oc = b.get("oc_possibility")
        b["oc_possibility"] = (oc[0] if isinstance(oc, list) and oc else None)
    by_slug = {b["slug"]: b for b in base}
    R["baseline_source"] = {"count": len(base), "slug_unique": len(by_slug) == len(base),
                            "last_updated": _count((b.get("last_updated") or "")[:10] for b in base),
                            "external_id_slug_form": sorted(b["slug"] for b in base
                                                            if not (b.get("external_id") or "").startswith("rikuden_"))}

    # ── #111 重複除去（同一ファイル内・名称＋電圧面・名称非公開は対象外・ルール②は使わない）──
    kept, excluded = apply_series_dedup(
        raw_rows, base_ids=set(by_slug), base_names={}, key_id="slug", key_name="dedup_name",
        value_keys=("cap_operational_mw", "forecast_flow_mw", "cap_avail_mw"), group_key="src_file")
    R["dedupe"] = {"before": len(raw_rows), "after": len(kept), "removed": len(excluded),
                   "breakdown": summarize(excluded),
                   "examples": [{"slug": e["slug"], "name": e["name"], "reason": e["exclude_reason"]} for e in excluded[:5]]}

    # ── 突合（8/16 と同じ: 変電所No → slug）──
    csv_slugs = [r["slug"] for r in kept]
    matched = [(by_slug[r["slug"]], r) for r in kept if r["slug"] in by_slug]
    new_rows = [r for r in kept if r["slug"] not in by_slug]
    removed = [b for b in base if b["slug"] not in set(csv_slugs)]

    # 1 対 1 の確かめ: slug の一意・external_id の一致・名称＋電圧面の一致
    eid_same = sum(1 for b, r in matched if b.get("external_id") == r["external_id"])
    eid_diff = [{"slug": b["slug"], "baseline": b.get("external_id"), "csv": r["external_id"]}
                for b, r in matched if b.get("external_id") != r["external_id"]]
    name_diff, volt_diff = [], []
    for b, r in matched:
        if (b.get("name") or "").strip() != (r["name"] or "").strip():
            name_diff.append((b, r))
        if not (num_eq(b.get("voltage_primary_kv"), r["voltage_primary_kv"])
                and num_eq(b.get("voltage_secondary_kv"), r["voltage_secondary_kv"])):
            volt_diff.append({"slug": b["slug"], "name": b.get("name"),
                              "from": face(b.get("voltage_primary_kv"), b.get("voltage_secondary_kv")),
                              "to": face(r["voltage_primary_kv"], r["voltage_secondary_kv"])})
    R["key_check"] = {"csv_slug_unique": len(set(csv_slugs)) == len(csv_slugs),
                      "external_id_same": eid_same, "external_id_diff": eid_diff,
                      "name_same": len(matched) - len(name_diff), "voltage_same": len(matched) - len(volt_diff)}
    print(f"  マッチ {len(matched)}・新規 {len(new_rows)}・消滅 {len(removed)}・external_id 一致 {eid_same}・名称の違い {len(name_diff)}・電圧の違い {len(volt_diff)}")

    # ── 同一No.の名称変更の区分（#4）──
    all_names = {(r["name"] or "").strip() for r in kept}
    renames = []
    for b, r in name_diff:
        bn, rn = (b.get("name") or "").strip(), (r["name"] or "").strip()
        bh, rh = bn.startswith("(名称非公開)"), not r["name_disclosed"]
        if bh and not rh:
            cat = "非公開→実名"
        elif not bh and rh:
            cat = "実名→非公開"
        elif bn in all_names:
            cat = "旧名称が別の行にある（振り直し疑い）"
        else:
            cat = "★差し替え疑い（旧名称が新CSVのどこにも無い）"
        renames.append({"slug": b["slug"], "old": bn, "new": rn, "category": cat})
        if cat.startswith("★"):
            R["requires_judgement"].append(f"{b['slug']}「{bn}」→「{rn}」: 旧名称が新CSVに無い（差し替え疑い・上書きしない）")
    R["renames"] = renames
    R["voltage_changed"] = volt_diff
    for v in volt_diff:
        R["requires_judgement"].append(f"{v['slug']}「{v['name']}」の電圧が {v['from']} → {v['to']} kV")
    if new_rows or removed:
        R["requires_judgement"].append(f"新規 {len(new_rows)} 件・消滅 {len(removed)} 件の扱い")

    # 8/16 に足した 3 件（external_id が slug の形のもの）が同じ No.・名称で残っているか
    added816 = []
    for s in R["baseline_source"]["external_id_slug_form"]:
        b = by_slug[s]
        r = next((x for x in kept if x["slug"] == s), None)
        added816.append({"slug": s, "name": b.get("name"), "external_id_stored": b.get("external_id"),
                         "in_new_csv": bool(r), "csv_no": r["no"] if r else None,
                         "csv_name": r["name"] if r else None,
                         "same_name": bool(r) and (r["name"] or "").strip() == (b.get("name") or "").strip()})
    R["added_0816"] = added816

    # ── 数値の変化 ──
    field_stats, changed = {}, set()
    for k in NUMS:
        chg = filled = lost = 0
        for b, r in matched:
            o, n = b.get(k), r.get(k)
            if o is None and n is not None:
                filled += 1
                changed.add(b["slug"])
            elif o is not None and n is None:
                lost += 1
            elif not num_eq(o, n):
                chg += 1
                changed.add(b["slug"])
        field_stats[LABEL[k]] = {"changed": chg, "filled": filled, "lost_to_undetermined": lost}
    field_stats["運用容量制約要因"] = {"changed": sum(1 for b, r in matched if (b.get("op_constraint") or None) != (r.get("op_constraint") or None)),
                                "filled": 0, "lost_to_undetermined": 0}

    # ── N-1（三値＋空欄。8/16 の CSV の原文と今回の原文の遷移）──
    _pf, prev_rows, _ = load_rows(PREV_SRC)
    prev = {r["slug"]: r for r in prev_rows}
    trans = {}
    for r in kept:
        p = prev.get(r["slug"])
        k = f"{n1_tri(p['n1_raw']) if p else '（8/16 に無い行）'} → {n1_tri(r['n1_raw'])}"
        trans[k] = trans.get(k, 0) + 1
    n1_changed = [{"slug": b["slug"], "name": b.get("name"), "old": b.get("n1_eligible"), "new": r["n1_eligible"],
                   "new_capacity_mw": r.get("n1_capacity_mw")}
                  for b, r in matched if r["n1_eligible"] is not None and r["n1_eligible"] != b.get("n1_eligible")]
    for x in n1_changed:
        changed.add(x["slug"])
    n1_undet = [{"operator": "北陸電力送配電", "area": "北陸", "slug": b["slug"], "external_id": r["external_id"],
                 "name": b.get("name"), "prefecture": b.get("prefecture"), "stored_n1_eligible": b.get("n1_eligible"),
                 "reason": "blank" if n1_tri(r["n1_raw"]) == "空欄" else "undetermined", "raw": r["n1_raw"],
                 "source": f"{r['src_file']}（{meta_to_iso(r['src_meta'])}公表）"}
                for b, r in matched if r["n1_eligible"] is None]
    try:
        st = json.loads(N1_STATUS.read_text(encoding="utf-8"))["entries"]
        st_hk = {k: v for k, v in st.items() if v.get("area") == "北陸"}
    except Exception:  # noqa: BLE001
        st_hk = {}
    us = {x["slug"] for x in n1_undet}
    R["n1"] = {"baseline_ok": sum(1 for b in base if b.get("n1_eligible") is True),
               "csv_ok": sum(1 for r in kept if r["n1_eligible"] is True),
               "csv_ok_zero_mw": sum(1 for r in kept if r["n1_eligible"] is True and r["n1_capacity_mw"] == 0),
               "csv_tri": _count(n1_tri(r["n1_raw"]) for r in kept),
               "transition_from_0816_csv": dict(sorted(trans.items(), key=lambda kv: -kv[1])),
               "changed": n1_changed,
               "ok_list": [{"slug": r["slug"], "name": r["name"], "kv": face(r["voltage_primary_kv"], r["voltage_secondary_kv"]),
                            "capacity_mw": r["n1_capacity_mw"]} for r in kept if r["n1_eligible"] is True],
               "n1_status_hokuriku": {"count": len(st_hk), "reasons": _count(v.get("reason") for v in st_hk.values()),
                                      "as_of": sorted({v.get("as_of") for v in st_hk.values()}, key=str),
                                      "only_in_status": sorted(set(st_hk) - us), "only_in_csv": sorted(us - set(st_hk))}}
    R["n1_undetermined"] = {"count": len(n1_undet), "by_reason": _count(x["reason"] for x in n1_undet), "entries": n1_undet}

    # ── 出力制御の可能性（2 通りの読み・既定は選ばない）──
    cells = {}
    for b, r in matched:
        k = f"CSV「{r['oc_raw'] or '（空）'}」× 当方「{'有り' if b.get('oc_possibility') == '有り' else '空'}」"
        cells[k] = cells.get(k, 0) + 1
    add_yes = [b["slug"] for b, r in matched if r["oc_possibility"] == "有り" and b.get("oc_possibility") != "有り"]
    dash_yes = [{"slug": b["slug"], "name": b.get("name"), "raw": r["oc_raw"]}
                for b, r in matched if r["oc_possibility"] is None and b.get("oc_possibility") == "有り"]
    R["oc"] = {"csv_raw": _count(r["oc_raw"] or "（空）" for r in kept),
               "baseline": _count("有り" if b.get("oc_possibility") == "有り" else "空" for b in base),
               "cells": cells,
               "reading_A_dash_is_blank": {"add_yes": len(add_yes), "clear_yes": len(dash_yes),
                                           "after_yes": sum(1 for b, r in matched if r["oc_possibility"] == "有り")},
               "reading_B_dash_keeps_current": {"add_yes": len(add_yes), "clear_yes": 0,
                                                "after_yes": sum(1 for b, r in matched if r["oc_possibility"] == "有り" or b.get("oc_possibility") == "有り")},
               "note_0816": "8/16 の本実行は既存 271 件の出力制御の可能性を送っていない（新設 3 件だけ「有り」を入れた）",
               "add_yes_slugs": add_yes, "dash_but_yes": dash_yes}

    # ── 文字の欄（数だけ）・公表側の列ごとの変化 ──
    TEXT = [("text_self", "oc_target_self", "出力制御の対象設備（当該設備）"),
            ("text_upper", "oc_target_upper", "出力制御の対象設備（上位系設備）"),
            ("text_notes", "notes", "備考")]
    td = {}
    for rk, bk, lab in TEXT:
        d = [(b, r) for b, r in matched if tnorm(r.get(rk)) != tnorm(b.get(bk))]
        td[lab] = {"baseline_key": bk, "count": len(d),
                   "only_csv_has_value": sum(1 for b, r in d if not tnorm(b.get(bk))),
                   "only_baseline_has_value": sum(1 for b, r in d if not tnorm(r.get(rk))),
                   "both_differ": sum(1 for b, r in d if tnorm(b.get(bk)) and tnorm(r.get(rk))),
                   "examples": [(b["slug"], b.get(bk), r.get(rk)) for b, r in d[:3]]}
    R["text_fields"] = {"vs_baseline": td, "normalize": "NFKC・空白全除去・ダッシュだけの値は空"}
    PUB = [("name", "変電所名"), ("voltage_primary_kv", "電圧(一次)"), ("voltage_secondary_kv", "電圧(二次)"),
           ("units", "台数"), ("capacity_total_mw", "設備容量"), ("cap_operational_mw", "運用容量"),
           ("op_constraint", "運用容量制約要因"), ("forecast_flow_mw", "予想潮流"), ("cap_avail_mw", "空き容量"),
           ("n1_raw", "N-1電制適用可否（原文）"), ("n1_capacity_mw", "N-1電制適用可能量"),
           ("oc_raw", "平常時出力制御の可能性（原文）"), ("text_self", "当該設備"), ("text_upper", "上位系設備"),
           ("text_notes", "備考")]
    pub = {lab: 0 for _, lab in PUB}
    for r in kept:
        p = prev.get(r["slug"])
        if not p:
            continue
        for k, lab in PUB:
            a, c = p.get(k), r.get(k)
            if k.startswith("text_") or k.endswith("_raw"):
                pub[lab] += tnorm(a) != tnorm(c)
            elif k in NUMS or k.startswith("voltage"):
                pub[lab] += not num_eq(a, c)
            else:
                pub[lab] += (a or None) != (c or None)
    R["published_changes_since_0816"] = {"by_column": pub, "rows_prev": len(prev_rows), "rows_now": len(kept),
                                         "only_now": sorted(set(r["slug"] for r in kept) - set(prev)),
                                         "only_prev": sorted(set(prev) - set(r["slug"] for r in kept))}

    # ── 空き容量の増減 ──
    dec, inc = [], []
    for b, r in matched:
        o, n = b.get("cap_avail_mw"), r.get("cap_avail_mw")
        if o is None or n is None or num_eq(o, n):
            continue
        rec = {"slug": b["slug"], "name": b.get("name"), "prefecture": b.get("prefecture"),
               "kv": face(r["voltage_primary_kv"], r["voltage_secondary_kv"]), "old": o, "new": n, "delta": round(n - o, 6)}
        (dec if n < o else inc).append(rec)
    dec.sort(key=lambda x: (x["delta"], x["slug"]))
    inc.sort(key=lambda x: (-x["delta"], x["slug"]))
    zeroed = [d for d in dec if d["new"] == 0]
    lost_avail = [{"slug": b["slug"], "name": b.get("name"), "old": b.get("cap_avail_mw"), "raw": "-"}
                  for b, r in matched if b.get("cap_avail_mw") is not None and r.get("cap_avail_mw") is None]

    # ── 県別 ──
    lab = lambda p: p or "基幹系統（prefecture なし）"  # noqa: E731
    R["prefecture"] = {"current": _count(lab(b.get("prefecture")) for b in base),
                       "after": _count([lab(b.get("prefecture")) for b, r in matched] + [lab(r["prefecture"]) for r in new_rows])}

    # ── 8/16 の裁定を当てた見込み（計画ファイルは書かない）──
    vals_any, n1_keep = 0, 0
    field_cnt = {}
    for b, r in matched:
        ch = [k for k in NUMS if r.get(k) is not None and not num_eq(b.get(k), r.get(k))]
        if r["n1_eligible"] is None:
            n1_keep += b.get("n1_eligible") is not None
        elif r["n1_eligible"] != b.get("n1_eligible"):
            ch.append("n1_eligible")
        for k in ch:
            field_cnt[k] = field_cnt.get(k, 0) + 1
        vals_any += bool(ch)
    iso = sorted({meta_to_iso(r["src_meta"]) for r in kept})
    R["plan_preview"] = {"rulings": "8/16 の作り（e32caaa の microcms_update_2608.ts）を当てた形。計画ファイルは書いていない",
                         "patch": len(matched), "patch_with_value_change": vals_any, "post": len(new_rows),
                         "n1_kept": n1_keep, "fields": field_cnt, "last_updated_after": iso,
                         "source_url_after": sorted({f"{SOURCE_BASE}/{r['src_file']}" for r in kept})}

    dpct = (len(kept) - len(base)) / len(base) * 100
    if abs(dpct) > 10:
        R["warnings"].append(f"件数が {dpct:+.1f}% 変動（±10%超）")
    R.update({
        "counts": {"baseline": len(base), "new_total": len(kept), "matched": len(matched), "new_records": len(new_rows),
                   "disappeared": len(removed), "renamed": len(renames), "voltage_changed": len(volt_diff),
                   "changed": len(changed), "unchanged": len(matched) - len(changed), "delta_pct": round(dpct, 2),
                   "name_hidden_rows": sum(1 for r in kept if not r["name_disclosed"]),
                   "by_group": _count(r["group"] for r in kept)},
        "field_stats": field_stats,
        "avail_decreased": {"count": len(dec), "zeroed": len(zeroed), "top10": dec[:10], "zeroed_list": zeroed},
        "avail_increased": {"count": len(inc), "top5": inc[:5]},
        "avail_to_undetermined": lost_avail,
        "new_records_detail": [{"slug": r["slug"], "external_id": r["external_id"], "name": r["name"],
                                "kv": face(r["voltage_primary_kv"], r["voltage_secondary_kv"])} for r in new_rows],
        "disappeared_records": [{"slug": b["slug"], "external_id": b.get("external_id"), "name": b.get("name")} for b in removed],
    })

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    N1_OUT.write_text(json.dumps({
        "purpose": "公表CSVで N-1電制適用可否が未算定（-）または空欄の設備（北陸電力送配電分・2026-12-16 dry-run 時点の公表 2026-11-13）",
        "note": "再取込では上書きせず現値維持する。8/16 の一覧（_common/n1_undetermined.json の北陸分）は上書きしない。",
        "count": len(n1_undet), "entries": n1_undet}, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    write_md(R)
    c = R["counts"]
    print(f"  値の変化 {c['changed']}・変化なし {c['unchanged']}・空容量 減 {len(dec)}（ゼロ化 {len(zeroed)}）・増 {len(inc)}・値→未算定 {len(lost_avail)}")
    print(f"  N-1 可 {R['n1']['baseline_ok']}→{R['n1']['csv_ok']}・変化 {len(n1_changed)}・未算定/空欄 {len(n1_undet)}・遷移 {R['n1']['transition_from_0816_csv']}")
    print(f"  要判断 {len(R['requires_judgement'])}・警告 {len(R['warnings'])}")
    print(f"→ {OUT_JSON} / {OUT_MD} / {N1_OUT}")
    print("[dry-run] 完了（microCMS 書込なし）")
    if args.emit_plan:
        raw_base = json.loads(BASELINE.read_text(encoding="utf-8"))
        emit_plan(args.plan_out, args.fetched_on, raw_base, matched, new_rows, removed, renames, volt_diff,
                  strict=not args.no_expect)


def write_md(R):
    c = R["counts"]
    L = []
    A = L.append
    A(f"# 北陸電力送配電 予想潮流等 取込 dry-run 差分レポート（{R['generated']}・パーサー出力）\n")
    A("**microCMS への書込は行っていない（GET のみ）**\n")
    A("## ★要判断（パーサーが出したもの）\n")
    for w in R["requires_judgement"] or ["なし"]:
        A(f"- {w}")
    A("\n## 警告\n")
    for w in R["warnings"] or ["なし"]:
        A(f"- {w}")
    A("\n## (1) 取得ファイル（encoding は実測）\n")
    A("| ファイル | バイト | encoding | 1 行目 | データ行 |")
    A("|---|---:|---|---|---:|")
    for f in R["files"]:
        A(f"| `{SOURCE_BASE}/{f['file']}` | {f['bytes']:,} | {f['encoding']} | {f['meta_row']} | {f['data_rows']} |")
    A(f"\n見出しの行: {R['header']['checked']} 本とも 8/16 と同じ 16 列か → **{'同じ' if not R['header']['mismatch'] else '違う'}**\n")
    A("## (2) 版\n")
    A(f"- 当方: last_updated {R['baseline_source']['last_updated']}")
    A(f"- 新: {R['versions']}（割れ {'なし' if len(R['versions']) == 1 else 'あり'}）\n")
    d = R["dedupe"]
    A("## (3) 行数と重複除去（#111）\n")
    A(f"- 生 **{d['before']}** 行 → dedupe 後 **{d['after']}** 行（除去 **{d['removed']}** 件 {d['breakdown'] or ''}）・系統別 {c['by_group']}")
    A(f"- 名称が空（名称非公開）の行: {c['name_hidden_rows']}（同名判定の対象にしていない）・受理しなかった行（No. 欄がホワイトリスト外・#120）: {len(R['skipped_rows'])}")
    for e in d["examples"]:
        A(f"  - {e['slug']} 「{e['name']}」← {e['reason']}")
    A("")
    k = R["key_check"]
    A("## (4) 突合キー\n")
    A("- 主キー: **変電所No → slug `rkd-{地域}-{No 小文字 4 桁}`**（8/16 の `parse_hokuriku_csv.py` と同じ）")
    A(f"- 確かめ: baseline の slug 一意 {R['baseline_source']['slug_unique']}・CSV の slug 一意 {k['csv_slug_unique']}・"
      f"external_id が一致 {k['external_id_same']}/{c['matched']}・名称が一致 {k['name_same']}/{c['matched']}・電圧面が一致 {k['voltage_same']}/{c['matched']}")
    for x in k["external_id_diff"]:
        A(f"  - external_id が違う: `{x['slug']}` 当方 `{x['baseline']}` ／ CSV から作ると `{x['csv']}`")
    A("")
    A("## (5) 増減\n")
    A("| 区分 | 件数 |")
    A("|---|---:|")
    for lab_, v in (("baseline（microCMS GET）", c["baseline"]), ("新 CSV（dedupe 後）", c["new_total"]), ("マッチ", c["matched"]),
                    ("新規", c["new_records"]), ("消滅", c["disappeared"]), ("名称の変化", c["renamed"]),
                    ("電圧の変化", c["voltage_changed"]), ("値が変わるレコード / 変化なし", f"{c['changed']} / {c['unchanged']}"),
                    ("増減率", f"{c['delta_pct']:+.2f}%")):
        A(f"| {lab_} | {v} |")
    A("")
    A("| 欄 | 値の変化 | 当方が空→値 | 値→未算定（現値維持） |")
    A("|---|---:|---:|---:|")
    for kk, v in R["field_stats"].items():
        A(f"| {kk} | {v['changed']} | {v['filled']} | {v['lost_to_undetermined']} |")
    A("")
    for x in R["new_records_detail"]:
        A(f"- 新規: `{x['slug']}` `{x['external_id']}` 「{x['name']}」{x['kv']}kV")
    for x in R["disappeared_records"]:
        A(f"- 消滅（勝手に消さない）: `{x['slug']}` `{x['external_id']}` 「{x['name']}」")
    A("\n## (6) 当方に無い設備群\n")
    A(f"- 系統別の行数（新 CSV）: {c['by_group']}。baseline の県別: {R['prefecture']['current']}")
    A("- 8/16 に足した 3 件:")
    for x in R["added_0816"]:
        A(f"  - `{x['slug']}`「{x['name']}」（当方の external_id `{x['external_id_stored']}`）: 新 CSV に {'あり' if x['in_new_csv'] else '**なし**'}"
          f"（No. {x['csv_no']}・名称 {'同じ' if x['same_name'] else '違う: ' + str(x['csv_name'])}）")
    A("")
    dec, inc = R["avail_decreased"], R["avail_increased"]
    A("## (7) 空き容量が減った／ゼロになった変電所\n")
    A(f"**減 {dec['count']} 件（うちゼロ化 {dec['zeroed']} 件）**・増 {inc['count']} 件・値→「-」{len(R['avail_to_undetermined'])} 件（現値維持）\n")
    if dec["top10"]:
        A("| slug | 変電所 | 県 | 電圧 | 当方 | 新 | 差 |")
        A("|---|---|---|---|---:|---:|---:|")
        for x in dec["top10"]:
            A(f"| `{x['slug']}` | {x['name']} | {x['prefecture'] or '基幹'} | {x['kv']} | {x['old']:g} | {x['new']:g} | {x['delta']:+g} |")
        A("")
    if dec["zeroed_list"]:
        A("ゼロ化: " + "・".join(f"{x['name']}（`{x['slug']}` {x['old']:g}→0）" for x in dec["zeroed_list"]) + "\n")
    if R["avail_to_undetermined"]:
        A("値→「-」: " + "・".join(f"{x['name']}（`{x['slug']}` 当方 {x['old']:g}）" for x in R["avail_to_undetermined"]) + "\n")
    A("### 増えた上位 5\n")
    if inc["top5"]:
        A("| slug | 変電所 | 県 | 電圧 | 当方 | 新 | 差 |")
        A("|---|---|---|---|---:|---:|---:|")
        for x in inc["top5"]:
            A(f"| `{x['slug']}` | {x['name']} | {x['prefecture'] or '基幹'} | {x['kv']} | {x['old']:g} | {x['new']:g} | {x['delta']:+g} |")
    else:
        A("該当なし")
    A("")
    nu = R["n1_undetermined"]
    A("## (8) 未算定で boolean が潰れる件数（現値維持）\n")
    A(f"- N-1電制適用可否が「-」または空欄: **{nu['count']} 件**（{nu['by_reason']}）。既定＝送らず現値維持。一覧は `_common/n1_undetermined_hokuriku_2612.json`")
    A(f"- 出力制御の可能性が「-」で当方が「有り」: {len(R['oc']['dash_but_yes'])} 件\n")
    A("## (9) 同一 No. の名称変更・差し替え疑い\n")
    if R["renames"]:
        for x in R["renames"]:
            A(f"- `{x['slug']}`「{x['old']}」→「{x['new']}」: {x['category']}")
    else:
        A("- 0 件（274 件とも同じ No. で同じ名称。名称非公開 21 件も非公開のまま）")
    if R["voltage_changed"]:
        for v in R["voltage_changed"]:
            A(f"- 電圧の変化: `{v['slug']}`「{v['name']}」{v['from']} → {v['to']} kV")
    A("")
    n1 = R["n1"]
    A("## (10) N-1 電制（三値＋空欄）\n")
    A(f"- 可: 当方 **{n1['baseline_ok']}** → 新 CSV **{n1['csv_ok']}**（うち可能量 0MW の可 {n1['csv_ok_zero_mw']}）")
    A(f"- 新 CSV の内訳: {n1['csv_tri']}")
    A(f"- 既存レコードでの可否の変化: **{len(n1['changed'])} 件**")
    for x in n1["changed"]:
        A(f"  - `{x['slug']}` {x['name']}: {x['old']} → {x['new']}（可能量 {x['new_capacity_mw']}）")
    A("\n| 8/16 の CSV → 今回の CSV | 行 |")
    A("|---|---:|")
    for kk, v in n1["transition_from_0816_csv"].items():
        A(f"| {kk} | {v} |")
    s = n1["n1_status_hokuriku"]
    A(f"\n- `src/data/n1-status.json` の北陸: {s['count']} 件（{s['reasons']}・as_of {s['as_of']}）。今回の「-」・空欄にだけある {s['only_in_csv']}・n1-status にだけある {s['only_in_status']}\n")
    o = R["oc"]
    A("## (10b) 平常時出力制御の可能性（2 通りの読み・既定は選ばない）\n")
    A(f"- CSV の原文: {o['csv_raw']}")
    A(f"- 当方の現値: {o['baseline']}・{o['note_0816']}\n")
    A("| CSV × 当方 | 件数 |")
    A("|---|---:|")
    for kk, v in sorted(o["cells"].items(), key=lambda kv: -kv[1]):
        A(f"| {kk} | {v} |")
    a, b_ = o["reading_A_dash_is_blank"], o["reading_B_dash_keeps_current"]
    A("\n| 読み | 空→有り | 有り→空 | 取込後の「有り」 |")
    A("|---|---:|---:|---:|")
    A(f"| A: 「-」「－」は空（公表どおり） | {a['add_yes']} | {a['clear_yes']} | {a['after_yes']} |")
    A(f"| B: 「-」「－」は未算定（現値維持） | {b_['add_yes']} | {b_['clear_yes']} | {b_['after_yes']} |")
    A("")
    A("## (11) 県別件数\n")
    A("| 区分 | 現行（baseline） | 取込後 |")
    A("|---|---:|---:|")
    for kk in sorted(set(R["prefecture"]["current"]) | set(R["prefecture"]["after"])):
        A(f"| {kk} | {R['prefecture']['current'].get(kk, 0)} | {R['prefecture']['after'].get(kk, 0)} |")
    A("")
    A("## (12) 文字の欄が baseline と違う件数（数だけ・8/16 の本実行では既存レコードに書いていない欄）\n")
    A("| 欄 | baseline の欄 | 違う | CSV だけ値 | baseline だけ値 | 両方値で違う |")
    A("|---|---|---:|---:|---:|---:|")
    for kk, v in R["text_fields"]["vs_baseline"].items():
        A(f"| {kk} | `{v['baseline_key']}` | {v['count']} | {v['only_csv_has_value']} | {v['only_baseline_has_value']} | {v['both_differ']} |")
    A(f"\n比べ方: {R['text_fields']['normalize']}\n")
    p = R["published_changes_since_0816"]
    A("## (13) 公表側の列ごとの変化（8/16 の CSV → 今回の CSV・当方の持ち方と無関係）\n")
    A(f"8/16 の行 {p['rows_prev']}・今回 {p['rows_now']}・今回だけの slug {p['only_now']}・8/16 だけの slug {p['only_prev']}\n")
    A("| 列 | 変わった行 |")
    A("|---|---:|")
    for kk, v in p["by_column"].items():
        A(f"| {kk} | {v} |")
    pp = R["plan_preview"]
    A("\n## (14) 8/16 の作りを当てた見込み（本実行のとき・計画ファイルは書いていない）\n")
    A(f"- PATCH **{pp['patch']}** 件（うち値の変化 {pp['patch_with_value_change']}）・POST **{pp['post']}** 件")
    A(f"- 欄ごと: {pp['fields']}・N-1 未算定/空欄で現値維持 {pp['n1_kept']}")
    A(f"- last_updated → {pp['last_updated_after']}・source_url → {len(pp['source_url_after'])} 本の新しい CSV")
    OUT_MD.write_text("\n".join(L) + "\n", encoding="utf-8", newline="\n")


# =============================================================================
# --emit-plan（CA 本実行・2026-12-16）: 本実行の計画（microCMS には書かない）
# 裁定（02_計画・運営/検証記録_BZ北海道_CA北陸dry-run_確かめと裁定_2026-12-16_ユウ.md・便 §0）:
#   1. 数値の欄は dry run のとおり（値が変わるのは 66 件）。N-1 の未算定 212・空欄 13 は現値維持（送らない）。
#      出力制御の可能性は公表どおり（「有り」は ["有り"]・「-」「－」は []。読みが割れる行 0＝変化 0）。
#   2. 対象設備（上位系）は公表の文字のまま（strip だけ）。「-」「－」と空は空欄（null）。
#      当該設備・備考は差 0 のため書かない（送らない）。予想潮流は 8/16 と同じく書く。名称・電圧・県は書かない。
#   3. 8/16 に足した 3 件（rkd-toyama-tss0074〜0076）の external_id を rikuden_local01_TSS074〜076 に（CSV の No.・名称と同じことを確かめる）。
#   全件に last_updated（版の日 2026-11-13）・fetched_at（実行日）・source_url（その CSV の URL）。
# dry run の件数と 1 つでも違えば計画を作らない（strict）。
# =============================================================================
EXPECT_PLAN = {"matched": 274, "value_changed": 66, "cap_avail_mw": 33, "forecast_flow_mw": 26, "cap_operational_mw": 4,
               "capacity_total_mw": 4, "units": 1, "n1_capacity_mw": 1, "op_constraint": 0, "n1_eligible": 0,
               "n1_kept": 225, "n1_ok_after": 28, "oc_possibility": 0, "avail_dec": 25, "avail_zeroed": 0, "avail_inc": 8,
               "avail_positive_after": 197, "external_id": 3, "upper_tnorm_diff": 50}
POS_BY_PREF = {"石川県": 83, "富山県": 63, "福井県": 46, "基幹系統": 5}
EID_FIX = {"rkd-toyama-tss0074": ("local01", "TSS074", "早月第一66/22kV"),
           "rkd-toyama-tss0075": ("local01", "TSS075", "常願寺川第三"),
           "rkd-toyama-tss0076": ("local01", "TSS076", "(名称非公開) rikuden_local01_TSS076")}
PLAN_META = {"id", "createdAt", "updatedAt", "publishedAt", "revisedAt"}


def _txt(v):
    """公表の文字の欄: strip だけ（NFKC・空白の詰めはしない）。ダッシュだけと空は None"""
    v = (v or "").strip()
    return None if v in DASH else v


def _num(v):
    return int(v) if isinstance(v, float) and v.is_integer() else v


def emit_plan(plan_out, fetched_on, raw_base, matched, new_rows, removed, renames, volt_diff, strict=True):
    from collections import Counter
    errs = []
    raw = {b["slug"]: b for b in raw_base}
    if new_rows or removed or renames or volt_diff:
        errs.append(f"突合が dry run と違う: 新規 {len(new_rows)}・消滅 {len(removed)}・名称 {len(renames)}・電圧 {len(volt_diff)}")
    iso = lambda d: f"{d}T00:00:00.000Z"  # noqa: E731
    updates, cnt, trans, raw_diff = [], Counter(), Counter(), Counter()
    dec, inc, n1_kept, tdiff = [], [], [], 0
    for b, r in matched:
        rb = raw[b["slug"]]
        patch, changed = {}, []
        for k in NUMS:
            ov, nv = rb.get(k), r.get(k)
            if nv is None:
                if ov is not None:
                    errs.append(f"{b['slug']}: {k} が公表で「-」なのに現値 {ov}（dry run では 0）")
                continue
            if ov is None or not num_eq(ov, nv):
                patch[k] = _num(nv)
                changed.append(k)
        if (rb.get("op_constraint") or None) != (r.get("op_constraint") or None):
            if r.get("op_constraint") is None:
                errs.append(f"{b['slug']}: 制約要因が公表で「-」なのに現値 {rb.get('op_constraint')!r}")
            else:
                patch["op_constraint"] = r["op_constraint"]
                changed.append("op_constraint")
        if r.get("n1_eligible") is None:
            n1_kept.append(b["slug"])
        elif bool(rb.get("n1_eligible")) != r["n1_eligible"]:
            patch["n1_eligible"] = r["n1_eligible"]
            changed.append("n1_eligible")
        # 裁定 1: 出力制御の可能性は公表どおり（変化 0 の見込み）
        oc_raw = (r["oc_raw"] or "").strip()
        if oc_raw != "有り" and oc_raw not in DASH:
            errs.append(f"{b['slug']}: 出力制御の可能性が想定外の値 {r['oc_raw']!r}")
        oc_new = ["有り"] if oc_raw == "有り" else []
        if (rb.get("oc_possibility") or []) != oc_new:
            patch["oc_possibility"] = oc_new
            changed.append("oc_possibility")
        # 裁定 2: 上位系設備（公表の文字のまま）
        new, cur = _txt(r.get("text_upper")), _txt(rb.get("oc_target_upper"))
        if tnorm(r.get("text_upper")) != tnorm(rb.get("oc_target_upper")):
            tdiff += 1
        if new != cur:
            patch["oc_target_upper"] = new
            changed.append("oc_target_upper")
            trans["空→値" if cur is None else ("値→空" if new is None else "値→別の値")] += 1
        for rk, bk in (("text_self", "oc_target_self"), ("text_notes", "notes")):   # 書かない欄（差の数だけ）
            if _txt(r.get(rk)) != _txt(rb.get(bk)):
                raw_diff[bk] += 1
        # 裁定 3: external_id
        if rb.get("external_id") != r["external_id"]:
            fx = EID_FIX.get(b["slug"])
            if not fx or (r["group"], r["no"], (r["name"] or "").strip()) != fx or (rb.get("name") or "").strip() != fx[2]:
                errs.append(f"{b['slug']}: external_id {rb.get('external_id')}→{r['external_id']}（裁定の外か、No.・名称が違う）")
            patch["external_id"] = r["external_id"]
            changed.append("external_id")
        if (rb.get("name") or "").strip() != (r["name"] or "").strip():
            errs.append(f"{b['slug']}: 名称が違う")
        if not (num_eq(rb.get("voltage_primary_kv"), r["voltage_primary_kv"]) and num_eq(rb.get("voltage_secondary_kv"), r["voltage_secondary_kv"])):
            errs.append(f"{b['slug']}: 電圧が違う")
        patch["last_updated"] = iso(meta_to_iso(r["src_meta"]))
        patch["fetched_at"] = iso(fetched_on)
        patch["source_url"] = f"{SOURCE_BASE}/{r['src_file']}"
        for c in changed:
            cnt[c] += 1
        o, n = rb.get("cap_avail_mw"), r.get("cap_avail_mw")
        if o is not None and n is not None and not num_eq(o, n):
            rec = {"slug": b["slug"], "name": b.get("name"), "prefecture": rb.get("prefecture"), "old": _num(o), "new": _num(n),
                   "delta": round(n - o, 6)}
            (dec if n < o else inc).append(rec)
        updates.append({"slug": b["slug"], "id": rb["id"], "patch": patch, "changed": changed,
                        "before": {k: v for k, v in rb.items() if k not in PLAN_META}})
    dec.sort(key=lambda x: (x["delta"], x["slug"]))
    inc.sort(key=lambda x: (-x["delta"], x["slug"]))
    fin = lambda u, k: u["patch"][k] if k in u["patch"] else u["before"].get(k)  # noqa: E731
    value_changed = sum(1 for u in updates if set(u["changed"]) & set(NUMS + ["op_constraint", "n1_eligible"]))
    pos = Counter((u["before"].get("prefecture") or "基幹系統") for u in updates if (fin(u, "cap_avail_mw") or 0) > 0)
    got = {"matched": len(matched), "value_changed": value_changed, "n1_kept": len(n1_kept),
           "n1_ok_after": sum(1 for u in updates if fin(u, "n1_eligible") is True),
           "oc_possibility": cnt["oc_possibility"], "avail_dec": len(dec),
           "avail_zeroed": sum(1 for d in dec if d["new"] == 0), "avail_inc": len(inc),
           "avail_positive_after": sum(pos.values()), "external_id": cnt["external_id"], "upper_tnorm_diff": tdiff,
           **{k: cnt[k] for k in NUMS + ["op_constraint", "n1_eligible"]}}
    for k, v in got.items():
        if EXPECT_PLAN[k] != v:
            errs.append(f"{k}: 計画 {v} ≠ dry run {EXPECT_PLAN[k]}")
    if dict(pos) != POS_BY_PREF:
        errs.append(f"空容量プラスの県別 {dict(pos)} ≠ {POS_BY_PREF}")
    lu = Counter(u["patch"]["last_updated"][:10] for u in updates)
    if list(lu) != ["2026-11-13"]:
        errs.append(f"last_updated が 2026-11-13 の 1 種でない: {dict(lu)}")
    if errs and strict:
        raise SystemExit("想定の外のため計画を作らない:\n  " + "\n  ".join(errs[:40]))
    if errs:
        print("\n=== emit-plan（--no-expect）: 想定の外（止めずに一覧・この計画は本実行に使わない） ===\n  " + "\n  ".join(errs[:60]))
    display_changed = [u["slug"] for u in updates
                       if set(u["changed"]) & set(NUMS + ["op_constraint", "n1_eligible", "oc_possibility", "oc_target_upper"])]
    plan = {"generated": str(date.today()), "area": "北陸", "prefix": "rkd-", "endpoint": "substations",
            "fetched_on": fetched_on,
            "ruling": "02_計画・運営/検証記録_BZ北海道_CA北陸dry-run_確かめと裁定_2026-12-16_ユウ.md（便 §0 の 1〜3）",
            "expected": {"updates": len(updates), "creates": 0, **got, "display_changed": len(display_changed),
                         "positive_by_pref": dict(pos), "by_field": dict(cnt), "upper_transitions": dict(trans),
                         "not_written_raw_diff": dict(raw_diff), "last_updated_after": dict(lu)},
            "n1_undetermined_kept": n1_kept, "avail_decreased": dec, "avail_increased": inc,
            "display_changed_slugs": display_changed, "not_expected": errs, "strict": strict,
            "updates": updates, "creates": []}
    Path(plan_out).write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    print(f"\n=== emit-plan: PATCH {len(updates)}（値 {value_changed}・画面の値が変わる {len(display_changed)}）・N-1 可 {got['n1_ok_after']}")
    print(f"  列ごとの変化 {dict(cnt)}")
    print(f"  上位系設備の変化 {dict(trans)}（NFKC・空白除去の後で違う {tdiff}）・書かない欄の差 {dict(raw_diff)}")
    print(f"  空き容量 減 {len(dec)}（ゼロ化 {got['avail_zeroed']}）・増 {len(inc)}・プラス {dict(pos)}・last_updated {dict(lu)}")
    print(f"  -> {plan_out}")


if __name__ == "__main__":
    main()
