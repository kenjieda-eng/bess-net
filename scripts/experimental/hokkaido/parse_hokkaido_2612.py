# -*- coding: utf-8 -*-
"""
北海道電力ネットワーク 予想潮流等CSV（2026年11月30日更新版ほか・版 7 種）dry-run 差分レポート

依頼 BZ（2026-12-16）。**microCMS への書込は一切行わない（GET は fetch_baseline.py のみ）**。
8/17 の本実行（f17c51b）の parse_hokkaido_csv.py を写し、版の定数・出力先を置き換えた。
読み方（列・encoding・N-1・出力制御）と突合の規則（系統＋名称＋電圧面・容量はタイブレーカー）は同じ。

8/17 から足したもの:
  - baseline の基幹 35 件（hkd-kikan-*・external_id `hepco_sys_capa_kikan_{No}_v2-{二次電圧}`）を系統 kikan として突合する
  - 見出しの行が 8/17 と同じかの検査（違えば止める）
  - external_id（系統×No.×二次電圧）でも 1 対 1 に取れるかの検査（名称キーの結果と食い違いを数える）
  - 同一系統内の「消えた名称」と「現れた名称」の突き合わせ（改称・差し替え・電圧の変化）
  - 平常時出力制御の可能性の 2 通りの読み（「―」を空と読むか、未算定として現値維持と読むか・既定は選ばない）
  - 文字の欄（当該設備・上位系設備・備考）が baseline と違う件数（数だけ）・公表側の変化（8/17 の ZIP → 今回）
  - 8/17 の裁定を当てたときの PATCH・POST の見込み件数（計画ファイルは書かない）
  - 重複除去の同名判定に電圧面を含める（関西 北大阪AB/BB の前例）

2026-12-16（BZ 本実行便・_QUEUE 199 行）: --emit-plan を足した（下の emit_plan・12/16 の裁定 1〜7）。
  python -I -B -X utf8 scripts/experimental/hokkaido/parse_hokkaido_2612.py --emit-plan --fetched-on 2026-12-16 \\
      --src <取り直した ZIP> --baseline <書込直前の GET> --out-json <scratchpad> --out-md <scratchpad> --n1-out <scratchpad> \\
      --plan-out scripts/experimental/hokkaido/update_plan_202612.json
  12/16 の dry-run の記録（reports/grid-hokkaido-dryrun-2026-12-16.*・_common/n1_undetermined_hokkaido_2612.json）は上書きしない（出力先を変える）。
"""
import argparse, csv, io, json, re, sys, unicodedata, zipfile
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "_common"))
from series_dedup import apply_series_dedup, summarize  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SRC = HERE / "zip_202611"
PREV_SRC = HERE / "zip_202607"
BASELINE = HERE / "baseline_live_2612.json"
OUT_JSON = Path("reports/grid-hokkaido-dryrun-2026-12-16.json")
OUT_MD = Path("reports/grid-hokkaido-dryrun-2026-12-16.md")
N1_OUT = HERE.parent / "_common" / "n1_undetermined_hokkaido_2612.json"
N1_STATUS = Path("src/data/n1-status.json")
BASE_URL = "https://www.hepco.co.jp/network/con_service/public_document"

EXPECTED_HEADER = [
    "変電所No", "変電所名", "電圧(一次)(kV)", "電圧(二次)(kV)", "台数", "設備容量(100%×台数)(MW)",
    "運用容量値(MW)", "運用容量制約要因", "予想潮流(MW)", "空容量(当該設備)(MW)", "空容量(上位系等考慮)(MW)",
    "N-1電制適用可否", "N-1電制適用可能量(MW)", "平常時出力制御の可能性",
    "平常時出力制御の可能性がある設備(当該設備)", "平常時出力制御の可能性がある設備(上位系設備)", "備考"]
COL = dict(no=0, name=1, kv1=2, kv2=3, units=4, cap_total=5, cap_op=6, constraint=7,
           flow=8, avail=9, avail_upper=10, n1=11, n1_mw=12, oc=13, t_self=14, t_upper=15, t_notes=16)
UNDETERMINED = {"-", "‐", "−", "－", "ー", "—", "―", ""}
NUMS = ["cap_avail_mw", "cap_avail_upper_mw", "cap_operational_mw", "forecast_flow_mw",
        "capacity_total_mw", "n1_capacity_mw", "units"]
LABEL = {"cap_avail_mw": "空容量(当該設備)", "cap_avail_upper_mw": "空容量(上位系等考慮)",
         "cap_operational_mw": "運用容量", "forecast_flow_mw": "予想潮流", "capacity_total_mw": "設備容量",
         "n1_capacity_mw": "N-1電制適用可能量", "units": "台数"}


def read_csv_bytes(b: bytes):
    """encoding は必ず実測。errors='ignore'/'replace' は使わない"""
    for enc in ("utf-8-sig", "cp932"):
        try:
            return b.decode(enc, errors="strict"), enc
        except UnicodeDecodeError:
            continue
    raise SystemExit("encoding 判定不能：レポートに記載して停止")


def clean(v):
    """★全角スペースは保持する（落とし穴 #111 注記2）"""
    if v is None:
        return None
    v = str(v).replace("\n", " ").strip()
    return None if v in UNDETERMINED else v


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
    """「可」→True /「不可　♯１」→False / 未算定（―）→None。★0MWの「可」を潰さない"""
    v = clean(v)
    if v is None:
        return None
    v = v.replace("　", " ").strip()
    if v.startswith("不可"):
        return False
    if v.startswith("可"):
        return True
    return None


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
    """文字の欄の比べ方: NFKC → 空白（改行を含む）を全部除く → ダッシュだけの値は空（九州 11/17 と同じ）"""
    s = re.sub(r"\s", "", unicodedata.normalize("NFKC", v or ""))
    return "" if s in ("", "-", "―", "ー", "‐", "−") else s


def meta_to_iso(meta: str):
    m = re.search(r"(\d{4})年(\d+)月(\d+)日", meta or "")
    return f"{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}" if m else None


def csv_eid(grp, no, kv2):
    if grp == "kikan":
        return f"hepco_sys_capa_kikan_{no}_v2-{kv2}"
    return f"hepco_map_forecast_tide_list_{grp[5:]}_{no}_v2-{kv2}"


def base_group(eid):
    m = re.match(r"^hepco_map_forecast_tide_list_(\d+)_", eid or "")
    if m:
        return "local" + m.group(1)
    if (eid or "").startswith("hepco_sys_capa_kikan_"):
        return "kikan"
    return "?"


def load_rows(src: Path):
    files, rows, headers = [], [], {}
    for z in sorted(src.glob("sys_capa_*.zip")):
        grp = re.search(r"sys_capa_(\w+)\.zip", z.name).group(1)
        with zipfile.ZipFile(z) as zf:
            for member in sorted(zf.namelist()):
                raw = zf.read(member)
                txt, enc = read_csv_bytes(raw)
                if "_Tr_" not in member:
                    files.append({"zip": z.name, "zip_bytes": z.stat().st_size, "member": member,
                                  "bytes": len(raw), "encoding": enc, "kind": "送電線(対象外)",
                                  "group": grp, "meta_row": None, "file_version": None, "data_rows": 0})
                    continue
                data = list(csv.reader(io.StringIO(txt)))
                meta = clean(data[0][0]) if data else None
                hdr = [c.replace("\n", " ").strip() for c in data[1]] if len(data) > 1 else []
                headers[member] = hdr
                fv = re.search(r"_Tr_(\d{6})_", member)
                cnt, skipped = 0, []
                for r in data[2:]:
                    if not r or len(r) < 17:
                        if any((c or "").strip() for c in (r or [])):
                            skipped.append(r[:3])
                        continue
                    no = clean(r[COL["no"]])
                    if not no or not no[0].isdigit():   # ホワイトリスト（#120）
                        skipped.append(r[:3])
                        continue
                    kv2 = to_float(r[COL["kv2"]])
                    name = clean(r[COL["name"]])
                    rows.append({
                        "group": grp, "no": no, "external_id": csv_eid(grp, no, kv2),
                        "name": name,
                        "dedup_name": (f"{name}|{kv1s(r)}/{kv2}" if name else None),
                        "voltage_primary_kv": to_float(r[COL["kv1"]]),
                        "voltage_secondary_kv": kv2,
                        "units": to_int(r[COL["units"]]),
                        "capacity_total_mw": to_float(r[COL["cap_total"]]),
                        "cap_operational_mw": to_float(r[COL["cap_op"]]),
                        "op_constraint": clean(r[COL["constraint"]]),
                        "forecast_flow_mw": to_float(r[COL["flow"]]),
                        "cap_avail_mw": to_float(r[COL["avail"]]),
                        "cap_avail_upper_mw": to_float(r[COL["avail_upper"]]),
                        "n1_eligible": parse_n1(r[COL["n1"]]),
                        "n1_raw": r[COL["n1"]],
                        "n1_capacity_mw": to_float(r[COL["n1_mw"]]),
                        "oc_possibility": parse_oc(r[COL["oc"]]),
                        "oc_raw": r[COL["oc"]],
                        "text_self": r[COL["t_self"]], "text_upper": r[COL["t_upper"]],
                        "text_notes": r[COL["t_notes"]],
                        "src_meta": meta, "src_version": fv.group(1) if fv else None,
                        "src_member": member,
                    })
                    cnt += 1
                files.append({"zip": z.name, "zip_bytes": z.stat().st_size, "member": member,
                              "bytes": len(raw), "encoding": enc, "kind": "変圧器", "group": grp,
                              "meta_row": meta, "file_version": fv.group(1) if fv else None,
                              "data_rows": cnt, "skipped_rows": skipped})
    return files, rows, headers


def kv1s(r):
    return to_float(r[COL["kv1"]])


def num_eq(a, b):
    if a is None or b is None:
        return a is None and b is None
    return abs(float(a) - float(b)) < 1e-9


def ident_key(name, kv1, kv2):
    """主キー＝名称＋電圧面（数値は float 正規化・#114）。容量・台数は主キーに混ぜない（#115）"""
    def n(v):
        return "-" if v is None else f"{float(v):g}"
    return f"{(name or '').strip()}|{n(kv1)}/{n(kv2)}"


def match(rows, base, gkey_rows="group"):
    """系統＋名称＋電圧面で突合。候補が複数のときだけ 設備容量→運用容量→台数 でタイブレーク"""
    bidx = {}
    for b in base:
        key = ident_key(b.get("name"), b.get("voltage_primary_kv"), b.get("voltage_secondary_kv"))
        bidx.setdefault((base_group(b.get("external_id")), key), []).append(b)
    matched, new, used = [], [], set()
    for r in rows:
        key = ident_key(r["name"], r["voltage_primary_kv"], r["voltage_secondary_kv"])
        cands = [c for c in bidx.get((r[gkey_rows], key), []) if id(c) not in used]
        if not cands:
            new.append(r)
            continue
        pool = cands
        if len(pool) > 1:
            for k in ("capacity_total_mw", "cap_operational_mw", "units"):
                exact = [c for c in pool if num_eq(c.get(k), r.get(k))]
                if len(exact) == 1:
                    pool = exact
                    break
                if exact:
                    pool = exact
        b = pool[0]
        used.add(id(b))
        matched.append((b, r))
    removed = [b for b in base if id(b) not in used]
    return matched, new, removed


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
        dflt = {str(OUT_JSON), str(OUT_MD), str(N1_OUT)}
        if {args.out_json, args.out_md, args.n1_out} & dflt:
            raise SystemExit("--emit-plan では dry-run の記録（12/16）を上書きしない: --out-json・--out-md・--n1-out を別の場所に")
    SRC, BASELINE = Path(args.src), Path(args.baseline)
    OUT_JSON, OUT_MD, N1_OUT = Path(args.out_json), Path(args.out_md), Path(args.n1_out)

    R = {"generated": date.today().isoformat(), "files": [], "warnings": [], "requires_judgement": []}

    print("=== 1. 取得ファイル・encoding 実測（ZIP25本・メンバー個別）===")
    files, raw_rows, headers = load_rows(SRC)
    R["files"] = files
    bad_hdr = {m: h for m, h in headers.items() if h != EXPECTED_HEADER}
    R["header"] = {"expected": EXPECTED_HEADER, "members_checked": len(headers), "mismatch": bad_hdr}
    if bad_hdr:
        print("★見出しの行が 8/17 と違う:", bad_hdr)
        R["requires_judgement"].append(f"見出しの行が 8/17 と違うメンバー {len(bad_hdr)} 本 → 止める")
    tr = [f for f in files if f["kind"] == "変圧器"]
    encs = {}
    for f in files:
        encs[f["encoding"]] = encs.get(f["encoding"], 0) + 1
    print(f"  ZIP {len(set(f['zip'] for f in files))}本 / メンバー {len(files)}（変圧器{len(tr)}・送電線{len(files)-len(tr)}）・encoding {encs}")
    vers = {}
    for f in tr:
        vers.setdefault((f["file_version"], f["meta_row"]), []).append(f["group"])
    R["versions"] = sorted([{"file_version": v, "meta_row": m, "iso": meta_to_iso(m or ""),
                             "groups": sorted(gs)} for (v, m), gs in vers.items()],
                           key=lambda x: x["iso"] or "", reverse=True)
    for v in R["versions"]:
        print(f"    {v['iso']}（{v['meta_row']}）→ {len(v['groups'])}系統 {v['groups']}")
    skipped = [(f["member"], s) for f in tr for s in f.get("skipped_rows", [])]
    R["skipped_rows"] = skipped
    print(f"  生データ行 {len(raw_rows)}（基幹 {sum(1 for r in raw_rows if r['group']=='kikan')}）・受理しなかった行 {len(skipped)}")

    # ── baseline（本番実データ GET・#113）──
    base = json.loads(BASELINE.read_text(encoding="utf-8"))
    for b in base:
        for k in NUMS + ["voltage_primary_kv", "voltage_secondary_kv"]:
            b.setdefault(k, None)
        oc = b.get("oc_possibility")
        b["oc_possibility"] = (oc[0] if isinstance(oc, list) and oc else None)
    base_lu = {}
    for b in base:
        base_lu[(b.get("last_updated") or "")[:10]] = base_lu.get((b.get("last_updated") or "")[:10], 0) + 1
    R["baseline_source"] = {
        "count": len(base), "last_updated": base_lu,
        "kikan_records": sum(1 for b in base if base_group(b.get("external_id")) == "kikan"),
        "prefecture": {str(k): sum(1 for b in base if b.get("prefecture") == k)
                       for k in sorted({b.get("prefecture") for b in base}, key=str)},
        "groups_unknown": sum(1 for b in base if base_group(b.get("external_id")) == "?"),
    }

    # ── #111 重複除去（同名判定に電圧面を含める・ルール②は opt-in しない #117）──
    kept, excluded = apply_series_dedup(
        raw_rows, base_ids={b["external_id"] for b in base}, base_names={},
        key_id="external_id", key_name="dedup_name",
        value_keys=("cap_operational_mw", "forecast_flow_mw", "cap_avail_mw", "capacity_total_mw"),
        group_key="src_member")
    R["dedupe"] = {"before": len(raw_rows), "after": len(kept), "removed": len(excluded),
                   "breakdown": summarize(excluded),
                   "examples": [{"external_id": e["external_id"], "name": e["name"],
                                 "reason": e["exclude_reason"]} for e in excluded[:5]]}
    print(f"\n=== 3. 重複除去: 生{len(raw_rows)} → {len(kept)}（除去{len(excluded)}）===")

    # ── 突合（系統＋名称＋電圧面）──
    matched, unmatched_new, removed = match(kept, base)

    # ── 系統×No.＋電圧面（一次・二次）でも 1 対 1 に取れるか（便の指示）──
    #   baseline の No. は external_id から取る。external_id は二次電圧しか持たないので、
    #   同じ No.・同じ二次電圧で一次電圧だけ違う組（大雪・愛別）は external_id だけでは 1 対 1 にならない
    def base_no(eid):
        m = re.match(r"^hepco_(?:map_forecast_tide_list_\d+|sys_capa_kikan)_(\d+)_v2-", eid or "")
        return m.group(1) if m else None

    def fkey(g, no, kv1, kv2):
        return (g, no, "-" if kv1 is None else f"{float(kv1):g}", "-" if kv2 is None else f"{float(kv2):g}")
    bk, ck, beid = {}, {}, {}
    for b in base:
        bk.setdefault(fkey(base_group(b.get("external_id")), base_no(b.get("external_id")),
                           b.get("voltage_primary_kv"), b.get("voltage_secondary_kv")), []).append(b)
        beid.setdefault(b.get("external_id"), []).append(b)
    for r in kept:
        ck.setdefault(fkey(r["group"], r["no"], r["voltage_primary_kv"], r["voltage_secondary_kv"]), []).append(r)
    pair_by_name = {id(r): b for b, r in matched}
    eid_check = {"baseline_key_unique": all(len(v) == 1 for v in bk.values()),
                 "csv_key_unique": all(len(v) == 1 for v in ck.values()),
                 "baseline_external_id_shared": [[x["slug"] for x in v] for v in beid.values() if len(v) > 1],
                 "same_pair_as_name_key": 0, "different_pair": []}
    for r in kept:
        bs = bk.get(fkey(r["group"], r["no"], r["voltage_primary_kv"], r["voltage_secondary_kv"]), [])
        bn = pair_by_name.get(id(r))
        if len(bs) == 1 and bn is bs[0]:
            eid_check["same_pair_as_name_key"] += 1
        else:
            eid_check["different_pair"].append({
                "group": r["group"], "no": r["no"], "csv_name": r["name"],
                "kv": f"{r['voltage_primary_kv']:g}/{r['voltage_secondary_kv']:g}",
                "no_face_points_to": (bs[0]["slug"] + " " + (bs[0].get("name") or "")) if bs else None,
                "name_key_points_to": (bn["slug"] + " " + (bn.get("name") or "")) if bn else None})
    R["eid_check"] = eid_check
    print(f"  突合: マッチ {len(matched)}・新規 {len(unmatched_new)}・消滅 {len(removed)}")
    print(f"  external_id でも同じ組: {eid_check['same_pair_as_name_key']}/{len(kept)}"
          f"・食い違い {len(eid_check['different_pair'])}")

    renumber = [{"slug": b["slug"], "name": b.get("name"), "group": r["group"],
                 "old_external_id": b.get("external_id"), "new_external_id": r["external_id"],
                 "kv": f"{r['voltage_primary_kv']:g}/{r['voltage_secondary_kv']:g}",
                 "capacity_total_mw": r["capacity_total_mw"]}
                for b, r in matched if b.get("external_id") != r["external_id"]]

    # ── 消えた名称と現れた名称の突き合わせ（同一系統内・#4）──
    all_csv_names = {r["name"] for r in kept if r["name"]}
    name_change = []
    for b in removed:
        g = base_group(b.get("external_id"))
        cands = [r for r in unmatched_new if r["group"] == g]
        same_eid = [r for r in cands if r["external_id"] == b.get("external_id")]
        same_name = [r for r in cands if (r["name"] or "") == (b.get("name") or "")]
        same_face_cap = [r for r in cands
                         if num_eq(r["voltage_primary_kv"], b.get("voltage_primary_kv"))
                         and num_eq(r["voltage_secondary_kv"], b.get("voltage_secondary_kv"))
                         and num_eq(r["capacity_total_mw"], b.get("capacity_total_mw"))]
        name_change.append({
            "slug": b["slug"], "name": b.get("name"), "external_id": b.get("external_id"), "group": g,
            "old_name_in_new_csv": (b.get("name") in all_csv_names),
            "same_eid_rows": [(r["no"], r["name"]) for r in same_eid],
            "same_name_other_voltage": [(r["no"], r["name"], r["voltage_primary_kv"], r["voltage_secondary_kv"]) for r in same_name],
            "same_face_and_capacity": [(r["no"], r["name"]) for r in same_face_cap]})
    hidden = [r for r in kept if r["name"] and "非公開" in r["name"]]
    R["name_change"] = name_change
    R["hidden_names_in_csv"] = [(r["group"], r["no"], r["name"]) for r in hidden]
    voltage_changed = []
    for x in name_change:
        if not x["old_name_in_new_csv"]:
            R["requires_judgement"].append(
                f"{x['slug']}「{x['name']}」が新CSVのどこにも無い（差し替え疑い・上書きしない）")
        b = next(bb for bb in removed if bb["slug"] == x["slug"])
        same_no = [r for r in unmatched_new if r["group"] == x["group"] and r["name"] == b.get("name")
                   and r["no"] == base_no(b.get("external_id"))]
        if len(same_no) == 1:
            r = same_no[0]
            x["category"] = "電圧面の変化（同じ系統・同じ No.・同じ名称）"
            other = {k: (b.get(k), r.get(k)) for k in NUMS + ["op_constraint"]
                     if not (num_eq(b.get(k), r.get(k)) if k in NUMS else (b.get(k) or None) == (r.get(k) or None))}
            voltage_changed.append({"slug": b["slug"], "name": b.get("name"), "group": x["group"], "no": r["no"],
                                    "from": f"{b.get('voltage_primary_kv'):g}/{b.get('voltage_secondary_kv'):g}",
                                    "to": f"{r['voltage_primary_kv']:g}/{r['voltage_secondary_kv']:g}",
                                    "old_external_id": b.get("external_id"), "new_external_id": r["external_id"],
                                    "other_fields_changed": other})
    R["voltage_changed"] = voltage_changed
    R["kikan_matched"] = sum(1 for b, r in matched if r["group"] == "kikan")
    vc_slugs = {v["slug"] for v in voltage_changed}
    for v in voltage_changed:
        R["requires_judgement"].append(
            f"{v['slug']}「{v['name']}」（{v['group']} No.{v['no']}）の電圧が {v['from']} → {v['to']} kV。"
            f"同じ設備として電圧と external_id を直すか（slug 維持）／今の値のままにするか")
    rest_new = [r for r in unmatched_new if not any(r["external_id"] == v["new_external_id"] for v in voltage_changed)]
    rest_removed = [b for b in removed if b["slug"] not in vc_slugs]
    if rest_new or rest_removed:
        R["requires_judgement"].append(f"真の新規 {len(rest_new)} 件・消滅 {len(rest_removed)} 件の扱い")

    # ── フィールド別の変化（数値）──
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
    oc_chg = sum(1 for b, r in matched if (b.get("op_constraint") or None) != (r.get("op_constraint") or None))
    field_stats["運用容量制約要因"] = {"changed": oc_chg, "filled": 0, "lost_to_undetermined": 0}

    # ── N-1（0 / 未算定 / 不可 を潰さない）──
    n1_changed, n1_undet = [], []
    for b, r in matched:
        o, n = b.get("n1_eligible"), r.get("n1_eligible")
        if n is None:
            n1_undet.append({"operator": "北海道電力ネットワーク", "area": "北海道",
                             "slug": b["slug"], "external_id": b.get("external_id"),
                             "name": b.get("name"), "prefecture": b.get("prefecture"),
                             "stored_n1_eligible": o, "raw": r["n1_raw"],
                             "source": f"{r['src_member']}（{meta_to_iso(r['src_meta'])}公表）"})
        elif o != n:
            n1_changed.append({"slug": b["slug"], "name": b.get("name"), "old": o, "new": n,
                               "new_capacity_mw": r.get("n1_capacity_mw")})
            changed.add(b["slug"])
    n1_ok_new = [r for r in kept if r["n1_eligible"] is True]
    try:
        st = json.loads(N1_STATUS.read_text(encoding="utf-8"))["entries"]
        st_hkd = {k: v for k, v in st.items() if v.get("area") == "北海道"}
    except Exception:  # noqa: BLE001
        st_hkd = {}
    undet_slugs = {x["slug"] for x in n1_undet}
    R["n1"] = {
        "baseline_ok": sum(1 for b in base if b.get("n1_eligible") is True),
        "csv_ok": len(n1_ok_new),
        "csv_ok_zero_mw": sum(1 for r in n1_ok_new if r["n1_capacity_mw"] == 0),
        "csv_ng": sum(1 for r in kept if r["n1_eligible"] is False),
        "csv_undetermined": sum(1 for r in kept if r["n1_eligible"] is None),
        "raw_breakdown": _count(r["n1_raw"].replace("　", " ") for r in kept),
        "changed": n1_changed,
        "ok_list": [{"group": r["group"], "no": r["no"], "name": r["name"],
                     "kv": f"{r['voltage_primary_kv']:g}/{r['voltage_secondary_kv']:g}",
                     "capacity_mw": r["n1_capacity_mw"]} for r in n1_ok_new],
        "n1_status_hokkaido": {"count": len(st_hkd), "slugs": sorted(st_hkd),
                               "as_of": sorted({v.get("as_of") for v in st_hkd.values()}, key=str),
                               "only_in_status": sorted(set(st_hkd) - undet_slugs),
                               "only_in_csv_undetermined": sorted(undet_slugs - set(st_hkd))},
    }
    R["n1_undetermined"] = {"count": len(n1_undet), "entries": n1_undet}

    # ── 平常時出力制御の可能性（2 通りの読み・既定は選ばない）──
    def ocb(v):
        return "有り" if v == "有り" else "空"
    oc_cells = {}
    for b, r in matched:
        k = f"CSV「{r['oc_raw'] or '（空）'}」× 当方「{ocb(b.get('oc_possibility'))}」"
        oc_cells[k] = oc_cells.get(k, 0) + 1
    to_add = [b["slug"] for b, r in matched if r["oc_possibility"] == "有り" and b.get("oc_possibility") != "有り"]
    dash_but_yes = [{"slug": b["slug"], "name": b.get("name"), "raw": r["oc_raw"]}
                    for b, r in matched if r["oc_possibility"] is None and b.get("oc_possibility") == "有り"]
    R["oc"] = {"csv_raw": _count((r["oc_raw"] or "（空）") for r in kept),
               "baseline": _count(ocb(b.get("oc_possibility")) for b in base),
               "cells": oc_cells,
               "reading_A_dash_is_blank": {"add_yes": len(to_add), "clear_yes": len(dash_but_yes),
                                           "after_yes": sum(1 for b, r in matched if r["oc_possibility"] == "有り")},
               "reading_B_dash_keeps_current": {"add_yes": len(to_add), "clear_yes": 0,
                                                "after_yes": sum(1 for b, r in matched
                                                                 if r["oc_possibility"] == "有り"
                                                                 or b.get("oc_possibility") == "有り")},
               "add_yes_slugs": to_add, "dash_but_yes": dash_but_yes}

    # ── 文字の欄（数だけ・8/17 の裁定では書いていない欄）──
    TEXT = [("text_self", "oc_target_self", "出力制御の対象設備（当該設備）"),
            ("text_upper", "oc_target_upper", "出力制御の対象設備（上位系設備）"),
            ("text_notes", "notes", "備考")]
    _prev_files, prev_rows, _ = load_rows(PREV_SRC)
    prev_idx = {}
    for r in prev_rows:
        prev_idx.setdefault((r["group"], ident_key(r["name"], r["voltage_primary_kv"], r["voltage_secondary_kv"])), []).append(r)
    text_diff = {}
    for rk, bk, label in TEXT:
        d = [(b, r) for b, r in matched if tnorm(r.get(rk)) != tnorm(b.get(bk))]
        text_diff[label] = {"baseline_key": bk, "count": len(d),
                            "only_csv_has_value": sum(1 for b, r in d if not tnorm(b.get(bk))),
                            "only_baseline_has_value": sum(1 for b, r in d if not tnorm(r.get(rk))),
                            "both_differ": sum(1 for b, r in d if tnorm(b.get(bk)) and tnorm(r.get(rk))),
                            "kikan": sum(1 for b, r in d if r["group"] == "kikan"),
                            "examples": [(b["slug"], b.get(bk), r.get(rk)) for b, r in d[:3]]}
    # 公表側の列ごとの変化（8/17 の ZIP → 今回の ZIP・名称＋電圧面で対応・当方の持ち方と無関係）
    PUB = [("voltage_primary_kv", "電圧(一次)"), ("units", "台数"), ("capacity_total_mw", "設備容量"),
           ("cap_operational_mw", "運用容量"), ("op_constraint", "運用容量制約要因"),
           ("forecast_flow_mw", "予想潮流"), ("cap_avail_mw", "空容量(当該設備)"),
           ("cap_avail_upper_mw", "空容量(上位系等考慮)"), ("n1_raw", "N-1電制適用可否（原文）"),
           ("n1_capacity_mw", "N-1電制適用可能量"), ("oc_raw", "平常時出力制御の可能性（原文）"),
           ("text_self", "当該設備"), ("text_upper", "上位系設備"), ("text_notes", "備考")]
    pub = {lab: 0 for _, lab in PUB}
    pub_unpaired = 0
    for r in kept:
        ps = prev_idx.get((r["group"], ident_key(r["name"], r["voltage_primary_kv"], r["voltage_secondary_kv"])), [])
        if len(ps) != 1:
            pub_unpaired += 1
            continue
        p = ps[0]
        for k, lab in PUB:
            a, c = p.get(k), r.get(k)
            if k.startswith("text_") or k.endswith("_raw"):
                if tnorm(a) != tnorm(c):
                    pub[lab] += 1
            elif isinstance(a, (int, float)) or isinstance(c, (int, float)):
                if not num_eq(a, c):
                    pub[lab] += 1
            elif (a or None) != (c or None):
                pub[lab] += 1
    R["text_fields"] = {"vs_baseline": text_diff, "normalize": "NFKC・空白全除去・ダッシュだけの値は空"}
    R["published_changes_since_0817"] = {"by_column": pub, "rows_prev": len(prev_rows),
                                         "rows_now": len(kept), "unpaired": pub_unpaired}

    # ── 空き容量の増減 ──
    dec, inc = [], []
    for b, r in matched:
        o, n = b.get("cap_avail_mw"), r.get("cap_avail_mw")
        if o is None or n is None or num_eq(o, n):
            continue
        rec = {"slug": b["slug"], "name": b.get("name"), "group": r["group"],
               "kv": f"{r['voltage_primary_kv']:g}/{r['voltage_secondary_kv']:g}",
               "old": o, "new": n, "delta": round(n - o, 6), "new_version": meta_to_iso(r["src_meta"])}
        (dec if n < o else inc).append(rec)
    dec.sort(key=lambda x: (x["delta"], x["slug"]))
    inc.sort(key=lambda x: (-x["delta"], x["slug"]))
    zeroed = [d for d in dec if d["new"] == 0]
    avail_lost = [{"slug": b["slug"], "name": b.get("name"), "old": b.get("cap_avail_mw"), "raw": "―"}
                  for b, r in matched if b.get("cap_avail_mw") is not None and r.get("cap_avail_mw") is None]

    # ── 系統別（件数・版・変化）──
    grp = {}
    for b in base:
        g = base_group(b.get("external_id"))
        grp.setdefault(g, {"old": 0, "new": 0, "old_lu": set(), "new_version": None, "changed": 0})
        grp[g]["old"] += 1
        grp[g]["old_lu"].add((b.get("last_updated") or "")[:10])
    for r in kept:
        grp.setdefault(r["group"], {"old": 0, "new": 0, "old_lu": set(), "new_version": None, "changed": 0})
        grp[r["group"]]["new"] += 1
        grp[r["group"]]["new_version"] = meta_to_iso(r["src_meta"])
    for b, r in matched:
        if b["slug"] in changed:
            grp[r["group"]]["changed"] += 1
    R["groups"] = {g: {"old": v["old"], "new": v["new"], "old_last_updated": sorted(v["old_lu"]),
                       "new_version": v["new_version"], "changed_records": v["changed"]}
                   for g, v in sorted(grp.items())}
    for g in ("local06", "local08"):
        v = R["groups"].get(g, {})
        if v.get("changed_records") or v.get("old_last_updated") != [v.get("new_version")]:
            R["warnings"].append(f"{g} は当方と同じ版の見込みだったが、変化 {v.get('changed_records')} 件・"
                                 f"当方 {v.get('old_last_updated')} → 新 {v.get('new_version')}")

    # ── 県別（現行＝baseline の prefecture／取込後＝matched の prefecture ＋新規）──
    def pref_label(b):
        return b.get("prefecture") or "基幹系統（prefecture なし）"
    R["prefecture"] = {"current": _count(pref_label(b) for b in base),
                       "after": _count(pref_label(b) for b, r in matched),
                       "new_records_unassigned": len(unmatched_new)}

    # ── 8/17 の裁定を当てた見込み（計画ファイルは書かない）──
    upd, upd_value, lu_change, n1_skip, oc_add, eid_upd = 0, 0, 0, 0, 0, 0
    lu_after = {}
    for b, r in matched:
        iso = meta_to_iso(r["src_meta"])
        upd += 1
        lu_after[iso] = lu_after.get(iso, 0) + 1
        vals = [k for k in NUMS if r.get(k) is not None and not num_eq(b.get(k), r.get(k))]
        if r.get("n1_eligible") is None:
            n1_skip += 1 if b.get("n1_eligible") is not None else 0
        elif r["n1_eligible"] != b.get("n1_eligible"):
            vals.append("n1_eligible")
        if r.get("oc_possibility") == "有り" and b.get("oc_possibility") != "有り":
            vals.append("oc_possibility")
            oc_add += 1
        if b.get("external_id") != r["external_id"]:
            vals.append("external_id")
            eid_upd += 1
        upd_value += 1 if vals else 0
        lu_change += 1 if (b.get("last_updated") or "")[:10] != iso else 0
    R["plan_preview"] = {"rulings": "8/17 の裁定 1〜4（f17c51b）を当てた形。計画ファイルは書いていない",
                         "patch": upd, "patch_with_value_change": upd_value,
                         "patch_last_updated_changes": lu_change, "post": len(unmatched_new),
                         "n1_undetermined_kept": n1_skip, "oc_add_yes": oc_add, "external_id_updates": eid_upd,
                         "last_updated_after": dict(sorted(lu_after.items(), reverse=True)),
                         "area_latest_after": max(lu_after) if lu_after else None,
                         "total_after": len(matched) + len(unmatched_new)}

    total_new = len(kept)
    delta_pct = (total_new - len(base)) / len(base) * 100
    if abs(delta_pct) > 10:
        R["warnings"].append(f"件数が {delta_pct:+.1f}% 変動（±10%超）")
    R.update({
        "counts": {"baseline": len(base), "new_total": total_new,
                   "new_kikan": sum(1 for r in kept if r["group"] == "kikan"),
                   "matched": len(matched), "new_records": len(unmatched_new),
                   "disappeared": len(removed), "renumbered": len(renumber),
                   "changed": len(changed), "unchanged": len(matched) - len(changed),
                   "delta_pct": round(delta_pct, 2)},
        "field_stats": field_stats,
        "avail_decreased": {"count": len(dec), "zeroed": len(zeroed), "top10": dec[:10], "zeroed_list": zeroed},
        "avail_increased": {"count": len(inc), "top5": inc[:5]},
        "avail_to_undetermined": avail_lost,
        "renumber": renumber,
        "new_records_detail": [{"external_id": r["external_id"], "name": r["name"], "group": r["group"],
                                "kv": f"{r['voltage_primary_kv']}/{r['voltage_secondary_kv']}"} for r in unmatched_new],
        "disappeared_records": [{"slug": b["slug"], "external_id": b.get("external_id"),
                                 "name": b.get("name")} for b in removed],
    })

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    N1_OUT.write_text(json.dumps({
        "purpose": "公表CSVで N-1電制適用可否が未算定（―）の設備（北海道電力NW分・2026-12-16 dry-run 時点の公表）",
        "note": "再取込では上書きせず現値維持する。_common/n1_undetermined.json への統合用。8/17 の n1_undetermined_hokkaido.json は上書きしない。",
        "count": len(n1_undet), "entries": n1_undet,
    }, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    write_md(R)
    c = R["counts"]
    print(f"  変化あり {c['changed']}・変化なし {c['unchanged']}・振り直し {c['renumbered']}")
    print(f"  空容量 減 {len(dec)}（ゼロ化 {len(zeroed)}）・増 {len(inc)}・値→未算定 {len(avail_lost)}")
    print(f"  N-1 可 {R['n1']['baseline_ok']}→{R['n1']['csv_ok']}・変化 {len(n1_changed)}・未算定 {len(n1_undet)}")
    print(f"  要判断 {len(R['requires_judgement'])}・警告 {len(R['warnings'])}")
    print(f"\n→ {OUT_JSON} / {OUT_MD} / {N1_OUT} 出力")
    print("[dry-run] 完了（microCMS 書込なし）")
    if args.emit_plan:
        raw_base = json.loads(BASELINE.read_text(encoding="utf-8"))
        emit_plan(args.plan_out, args.fetched_on, raw_base, matched, unmatched_new, removed, voltage_changed,
                  renumber, name_change, prev_rows, strict=not args.no_expect)


def _count(it):
    d = {}
    for x in it:
        d[str(x)] = d.get(str(x), 0) + 1
    return dict(sorted(d.items(), key=lambda kv: -kv[1]))


def write_md(R):
    c = R["counts"]
    L = []
    A = L.append
    A(f"# 北海道電力NW 予想潮流等 取込 dry-run 差分レポート（{R['generated']}・パーサー出力）\n")
    A("**microCMS への書込は行っていない（GET のみ）**\n")
    A("## ★要判断（パーサーが出したもの）\n")
    for w in R["requires_judgement"] or ["なし"]:
        A(f"- {w}")
    A("")
    A("## 警告\n")
    for w in R["warnings"] or ["なし"]:
        A(f"- {w}")
    A("")
    A("## (1) 取得ファイル（encoding は実測）\n")
    A(f"取得元: `{BASE_URL}/zip/`（公表ページの href から）\n")
    A("| ZIP | ZIP バイト | メンバー | 種別 | バイト | encoding | 1 行目 | データ行 |")
    A("|---|---:|---|---|---:|---|---|---:|")
    for f in R["files"]:
        A(f"| `{f['zip']}` | {f['zip_bytes']:,} | `{f['member']}` | {f['kind']} | {f['bytes']:,} | {f['encoding']} | "
          f"{f['meta_row'] or '—'} | {f['data_rows'] if f['kind']=='変圧器' else '—'} |")
    A("")
    h = R["header"]
    A(f"見出しの行: 変圧器 {h['members_checked']} 本とも 8/17 と同じ 17 列か → **{'同じ' if not h['mismatch'] else '違う: ' + str(list(h['mismatch']))}**\n")
    A("## (2) 版（当方 → 新・系統ごと）\n")
    A("| 新しい版 | 系統数 | 系統 |")
    A("|---|---:|---|")
    for v in R["versions"]:
        A(f"| {v['iso']}（{v['meta_row']}） | {len(v['groups'])} | {', '.join(v['groups'])} |")
    A("")
    A("| 系統 | 当方の last_updated | 新しい版 | 件数 当方→新 | 値が変わるレコード |")
    A("|---|---|---|---|---:|")
    for g, v in R["groups"].items():
        A(f"| {g} | {', '.join(v['old_last_updated'])} | {v['new_version']} | {v['old']} → {v['new']} | {v['changed_records']} |")
    A("")
    d = R["dedupe"]
    A("## (3) 行数と重複除去（#111）\n")
    A(f"- 生 **{d['before']}** 行 → dedupe 後 **{d['after']}** 行（除去 **{d['removed']}** 件 {d['breakdown'] or ''}）")
    A(f"- 受理しなかった行（No. 欄がホワイトリスト外・#120）: {len(R['skipped_rows'])} 行")
    for e in d["examples"]:
        A(f"  - {e['external_id']} 「{e['name']}」← {e['reason']}")
    A("- 同名判定は名称＋電圧面で行った。ルール②（baseline 名称一致）は使っていない（#117）\n")
    e = R["eid_check"]
    A("## (4) 突合キー\n")
    A("- 主キー: **系統（ZIP）＋名称＋電圧面**（8/17 の `parse_hokkaido_csv.py` と同じ）。設備容量→運用容量→台数は候補が複数のときのタイブレーカーだけ（#115）")
    A(f"- 確かめ（便の指示）: **系統×No.＋電圧面（一次・二次）** で取った組が名称キーの組と同じだったのは **{e['same_pair_as_name_key']} / {d['after']}**。"
      f"食い違い {len(e['different_pair'])} 件。キーの一意: baseline {e['baseline_key_unique']}・CSV {e['csv_key_unique']}")
    for x in e["different_pair"][:20]:
        A(f"  - {x['group']} No.{x['no']}「{x['csv_name']}」{x['kv']}kV: No.＋電圧面→ {x['no_face_points_to']} ／ 名称キー→ {x['name_key_points_to']}")
    A(f"- baseline で external_id を 2 件が共有している組（二次電圧しか持たないため・一次電圧で区別される）: {e['baseline_external_id_shared']}")
    A("")
    A("## (5) 増減\n")
    A("| 区分 | 件数 |")
    A("|---|---:|")
    A(f"| baseline（microCMS GET） | {c['baseline']} |")
    A(f"| 新 CSV（dedupe 後） | {c['new_total']}（うち基幹 {c['new_kikan']}） |")
    A(f"| マッチ | {c['matched']} |")
    A(f"| No. の振り直し（同一設備で external_id が変わる） | {c['renumbered']} |")
    A(f"| 新規 | {c['new_records']} |")
    A(f"| 消滅 | {c['disappeared']} |")
    A(f"| 値が変わるレコード / 変化なし | {c['changed']} / {c['unchanged']} |")
    A(f"| 増減率 | {c['delta_pct']:+.2f}% |")
    A("")
    A("| 欄 | 値の変化 | 当方が空→値 | 値→未算定（現値維持） |")
    A("|---|---:|---:|---:|")
    for k, v in R["field_stats"].items():
        A(f"| {k} | {v['changed']} | {v['filled']} | {v['lost_to_undetermined']} |")
    A("")
    if R["renumber"]:
        A("### No. の振り直し\n")
        A("| slug | 変電所 | 旧 external_id | 新 external_id | 電圧 |")
        A("|---|---|---|---|---|")
        for x in R["renumber"]:
            A(f"| `{x['slug']}` | {x['name']} | `{x['old_external_id']}` | `{x['new_external_id']}` | {x['kv']}kV |")
        A("")
    if R["new_records_detail"]:
        A("### 新規\n")
        for x in R["new_records_detail"]:
            A(f"- `{x['external_id']}` 「{x['name']}」{x['kv']}kV（{x['group']}）")
        A("")
    if R["disappeared_records"]:
        A("### 消滅（勝手に消さない）\n")
        for x in R["disappeared_records"]:
            A(f"- `{x['slug']}` {x['external_id']} 「{x['name']}」")
        A("")
    A("## (6) 当方に無い設備群\n")
    A(f"- 基幹: 新 CSV {c['new_kikan']} 件・baseline の基幹 {R['baseline_source']['kikan_records']} 件"
      f"（系統 kikan で名称キーがマッチしたもの {R['kikan_matched']} 件・残りは (9) の電圧面の変化）")
    A(f"- 系統が分からない baseline レコード: {R['baseline_source']['groups_unknown']} 件\n")
    dec, inc = R["avail_decreased"], R["avail_increased"]
    A("## (7) 空容量（当該設備）が減った／ゼロになった変電所\n")
    A(f"**減 {dec['count']} 件（うちゼロ化 {dec['zeroed']} 件）**・増 {inc['count']} 件・値→「―」{len(R['avail_to_undetermined'])} 件（現値維持）\n")
    if dec["top10"]:
        A("| slug | 変電所 | 系統 | 電圧 | 当方 | 新 | 差 | 新しい版 |")
        A("|---|---|---|---|---:|---:|---:|---|")
        for x in dec["top10"]:
            A(f"| `{x['slug']}` | {x['name']} | {x['group']} | {x['kv']} | {x['old']:g} | {x['new']:g} | {x['delta']:+g} | {x['new_version']} |")
        A("")
    if dec["zeroed_list"]:
        A("ゼロ化: " + "・".join(f"{x['name']}（`{x['slug']}` {x['old']:g}→0）" for x in dec["zeroed_list"]) + "\n")
    A("### 増えた上位 5\n")
    if inc["top5"]:
        A("| slug | 変電所 | 系統 | 電圧 | 当方 | 新 | 差 |")
        A("|---|---|---|---|---:|---:|---:|")
        for x in inc["top5"]:
            A(f"| `{x['slug']}` | {x['name']} | {x['group']} | {x['kv']} | {x['old']:g} | {x['new']:g} | {x['delta']:+g} |")
    else:
        A("該当なし")
    A("")
    nu = R["n1_undetermined"]
    A("## (8) 未算定で boolean が潰れる件数（現値維持）\n")
    A(f"- N-1電制適用可否が「―」: **{nu['count']} 件**（既定＝送らず現値維持）。一覧は `_common/n1_undetermined_hokkaido_2612.json`")
    A(f"- 平常時出力制御の可能性が「―」で当方が「有り」: {len(R['oc']['dash_but_yes'])} 件（(10b) の読み B なら現値維持）\n")
    if nu["entries"]:
        A("| slug | 変電所 | 当方の値 | 原文 |")
        A("|---|---|---|---|")
        for x in nu["entries"]:
            A(f"| `{x['slug']}` | {x['name']} | {x['stored_n1_eligible']} | {x['raw']} |")
        A("")
    A("## (9) 同一 No. の名称変更・差し替え疑い・電圧面の変化\n")
    if R["name_change"]:
        for x in R["name_change"]:
            A(f"- `{x['slug']}`「{x['name']}」: 区分 **{x.get('category', '未分類')}**・新 CSV に旧名称 {'あり' if x['old_name_in_new_csv'] else '**なし**'}・"
              f"同じ external_id の行 {x['same_eid_rows']}・同名で電圧が違う行 {x['same_name_other_voltage']}・"
              f"電圧面と設備容量が同じ行 {x['same_face_and_capacity']}")
    else:
        A("- 消滅 0 件のため該当なし（名称が変わった設備は無い）")
    for v in R["voltage_changed"]:
        A(f"- ★電圧面の変化: `{v['slug']}`「{v['name']}」{v['group']} No.{v['no']} {v['from']} → **{v['to']}** kV"
          f"（external_id `{v['old_external_id']}` → `{v['new_external_id']}`）。電圧以外で変わった欄: {v['other_fields_changed'] or 'なし'}")
    A(f"- 新 CSV の名称に「非公開」を含む行: {len(R['hidden_names_in_csv'])} 件\n")
    n1 = R["n1"]
    A("## (10) N-1 電制（三値）\n")
    A(f"- 可: 当方 **{n1['baseline_ok']}** → 新 CSV **{n1['csv_ok']}**（うち可能量 0MW の可 {n1['csv_ok_zero_mw']}）・"
      f"不可 {n1['csv_ng']}・未算定（―） {n1['csv_undetermined']}")
    A(f"- 既存レコードでの可否の変化: **{len(n1['changed'])} 件**")
    for x in n1["changed"]:
        A(f"  - `{x['slug']}` {x['name']}: {x['old']} → {x['new']}（可能量 {x['new_capacity_mw']}）")
    A(f"- 原文の内訳: {n1['raw_breakdown']}")
    s = n1["n1_status_hokkaido"]
    A(f"- `src/data/n1-status.json` の北海道: {s['count']} 件（as_of {s['as_of']}）。"
      f"今回の「―」にだけある {s['only_in_csv_undetermined']}・n1-status にだけある {s['only_in_status']}\n")
    A("| 系統 | No | 変電所 | 電圧 | N-1 可能量 |")
    A("|---|---|---|---|---:|")
    for x in n1["ok_list"]:
        A(f"| {x['group']} | {x['no']} | {x['name']} | {x['kv']} | {x['capacity_mw']} |")
    A("")
    o = R["oc"]
    A("## (10b) 平常時出力制御の可能性（2 通りの読み・既定は選ばない）\n")
    A(f"- CSV の原文: {o['csv_raw']}（有り／無し／空／ハイフン 3 種のうち、出てくるのはこれだけ）")
    A(f"- 当方の現値: {o['baseline']}")
    A("")
    A("| CSV × 当方 | 件数 |")
    A("|---|---:|")
    for k, v in sorted(o["cells"].items(), key=lambda kv: -kv[1]):
        A(f"| {k} | {v} |")
    A("")
    a, b_ = o["reading_A_dash_is_blank"], o["reading_B_dash_keeps_current"]
    A("| 読み | 空→有り | 有り→空 | 取込後の「有り」 |")
    A("|---|---:|---:|---:|")
    A(f"| A: 「―」は空（公表どおり） | {a['add_yes']} | {a['clear_yes']} | {a['after_yes']} |")
    A(f"| B: 「―」は未算定（現値維持・8/17 の作り） | {b_['add_yes']} | {b_['clear_yes']} | {b_['after_yes']} |")
    A("")
    if o["dash_but_yes"]:
        A("読みで割れる行（CSV「―」× 当方「有り」）: " + "・".join(f"`{x['slug']}` {x['name']}" for x in o["dash_but_yes"]) + "\n")
    A("## (11) 県別件数\n")
    A("| 区分 | 現行（baseline） | 取込後（マッチ分） |")
    A("|---|---:|---:|")
    for k in sorted(set(R["prefecture"]["current"]) | set(R["prefecture"]["after"])):
        A(f"| {k} | {R['prefecture']['current'].get(k, 0)} | {R['prefecture']['after'].get(k, 0)} |")
    A(f"\n新規で県が決まっていないもの: {R['prefecture']['new_records_unassigned']} 件\n")
    A("## (12) 文字の欄が baseline と違う件数（数だけ・8/17 の裁定では書いていない欄）\n")
    A("| 欄 | baseline の欄 | 違う | CSV だけ値 | baseline だけ値 | 両方値で違う | うち基幹 |")
    A("|---|---|---:|---:|---:|---:|---:|")
    for lab, v in R["text_fields"]["vs_baseline"].items():
        A(f"| {lab} | `{v['baseline_key']}` | {v['count']} | {v['only_csv_has_value']} | {v['only_baseline_has_value']} | {v['both_differ']} | {v['kikan']} |")
    A(f"\n比べ方: {R['text_fields']['normalize']}\n")
    p = R["published_changes_since_0817"]
    A("## (13) 公表側の列ごとの変化（8/17 の ZIP → 今回の ZIP・当方の持ち方と無関係）\n")
    A(f"8/17 の行 {p['rows_prev']}・今回 {p['rows_now']}・名称＋電圧面で対にならなかった行 {p['unpaired']}\n")
    A("| 列 | 変わった行 |")
    A("|---|---:|")
    for k, v in p["by_column"].items():
        A(f"| {k} | {v} |")
    A("")
    pp = R["plan_preview"]
    A("## (14) 8/17 の裁定を当てた見込み（本実行のとき・計画ファイルは書いていない）\n")
    A(f"- PATCH **{pp['patch']}** 件（うち値の変化 {pp['patch_with_value_change']}・last_updated が変わる {pp['patch_last_updated_changes']}）・POST **{pp['post']}** 件・取込後 {pp['total_after']} 件")
    A(f"- N-1 未算定で現値維持 {pp['n1_undetermined_kept']}・出力制御「有り」を足す {pp['oc_add_yes']}・external_id の更新 {pp['external_id_updates']}")
    A(f"- 取込後の last_updated: {pp['last_updated_after']} → エリアの代表日（最新）は **{pp['area_latest_after']}**")
    OUT_MD.write_text("\n".join(L) + "\n", encoding="utf-8", newline="\n")


# =============================================================================
# --emit-plan（BZ 本実行・2026-12-16）: 本実行の計画（microCMS には書かない）
# 裁定（02_計画・運営/検証記録_BZ北海道_CA北陸dry-run_確かめと裁定_2026-12-16_ユウ.md・便 §0）:
#   1. 西中川 hkd-kikan-0228 は公表どおり 187/100kV。同じ設備として PATCH（voltage_secondary_kv 66→100・external_id の v2 を 100.0 に）。
#      slug・名称・voltage_class は変えない。この行で電圧のほかに違う欄があれば止める。ほかの行で電圧が違えば止める。
#   2. 柏原 hkd-main-0351 は slug 維持・external_id を …_22_14_v2-6.6 → …_22_16_v2-6.6（8/17 の裁定 2）。
#   3. 平常時出力制御の可能性は公表どおり（読み A）。「―」は空欄（[]）。local07 の 9 件が 有り→空。
#   4. 対象設備（当該設備）・対象設備（上位系）は公表の文字のまま（strip だけ）。「―」と空は空欄（null）。
#   5. 備考（notes）は書かない。予想潮流は 8/17 と同じく書く。N-1 が「―」の行は現値維持（送らない）。
#   全件に last_updated（系統ごとの版の日）・fetched_at（実行日）・source_url（系統の ZIP）。
# dry run の件数と 1 つでも違えば計画を作らない（strict）。
# =============================================================================
EXPECT_PLAN = {"pairs": 459, "matched": 458, "value_changed": 79, "cap_avail_mw": 53, "cap_avail_upper_mw": 2,
               "cap_operational_mw": 3, "forecast_flow_mw": 22, "capacity_total_mw": 4, "n1_capacity_mw": 3, "units": 0,
               "op_constraint": 0, "n1_eligible": 0, "n1_ok_after": 24, "n1_kept": 8, "oc_add": 0, "oc_clear": 9,
               "oc_yes_after": 377, "avail_dec": 33, "avail_zeroed": 2, "avail_inc": 20, "avail_positive_after": 354,
               "voltage": 1, "external_id": 2, "text_self_tnorm_diff": 19, "text_upper_tnorm_diff": 87,
               # 12/16 本実行便その 2: 公表の文字のまま書く件数（西中川を含む 459 件）。上位系のうち半角の空白だけの違い 32 は
               # 書くが、訂正履歴の件数には数えない（EDAさん 12/16）。数えるのは空白をのぞいても違う 88 件と当該設備 20 件。
               "write_self": 20, "write_upper": 120, "write_upper_space_only": 32, "write_upper_counted": 88}
# oc_yes_after: 便の「385 → 376」は dry run の 458 件（西中川を除く）の数。西中川は前後とも「有り」なので、459 件では 386 → 377（12/16 本実行便で確かめた）
VOLT_ADOPT = {"hkd-kikan-0228": {"group": "kikan", "no": "228", "kv1": 187.0, "kv2_old": 66.0, "kv2_new": 100.0}}
# 12/16 の裁定（EDAさん 12/16 21:5x・本実行便その 2）: 西中川の上位系設備の違い（8/17「送63,送64,送68,送69」→ 11/30「送63,送64,送68」）は許す。
# 当方は空欄で、公表の文字が 8/17 から変わっただけ（同じ設備）。これと違う違いが出たら、今までどおり止める。
VOLT_ROW_KNOWN_DIFF = {"hkd-kikan-0228": {"text_upper": ("送63,送64,送68,送69", "送63,送64,送68")}}
RENUMBER_ADOPT = {"hkd-main-0351": ("hepco_map_forecast_tide_list_22_14_v2-6.6", "hepco_map_forecast_tide_list_22_16_v2-6.6")}
OC_CLEAR_NAMES = {"西札幌", "屯田", "琴似", "二十四軒", "宮の沢", "山の手", "西野三条", "手稲", "前田"}
PLAN_META = {"id", "createdAt", "updatedAt", "publishedAt", "revisedAt"}
DASH_TEXT = {"", "-", "―", "ー", "‐", "−", "－", "—"}


def _txt(v):
    """公表の文字の欄: strip だけ（NFKC・空白の詰めはしない）。ダッシュだけと空は None"""
    v = (v or "").strip()
    return None if v in DASH_TEXT else v


def _num(v):
    return int(v) if isinstance(v, float) and v.is_integer() else v


def emit_plan(plan_out, fetched_on, raw_base, matched, unmatched_new, removed, voltage_changed, renumber,
              name_change, prev_rows, strict=True):
    from collections import Counter
    errs = []
    raw = {b["slug"]: b for b in raw_base}
    if len(raw) != len(raw_base):
        errs.append("baseline の slug 重複")
    # ── 突合が dry run（＋裁定 1）と同じか ──
    vc = {v["slug"]: v for v in voltage_changed}
    if set(vc) != set(VOLT_ADOPT):
        errs.append(f"電圧が違う行が裁定の外: {sorted(vc)}")
    pairs = list(matched)
    for slug, a in VOLT_ADOPT.items():
        v = vc.get(slug)
        if not v:
            continue
        if v["other_fields_changed"]:
            errs.append(f"{slug}: 電圧のほかに違う欄（baseline と）: {v['other_fields_changed']}")
        bs = [b for b in removed if b["slug"] == slug]
        rs = [r for r in unmatched_new if r["group"] == a["group"] and r["no"] == a["no"]]
        if len(bs) != 1 or len(rs) != 1:
            errs.append(f"{slug}: 消滅側 {len(bs)}・新規側 {len(rs)}（1 対 1 でない）")
            continue
        r = rs[0]
        if not (num_eq(r["voltage_primary_kv"], a["kv1"]) and num_eq(r["voltage_secondary_kv"], a["kv2_new"])
                and num_eq(bs[0].get("voltage_secondary_kv"), a["kv2_old"]) and r["name"] == bs[0].get("name")):
            errs.append(f"{slug}: 電圧・名称が裁定と違う")
        # 8/17 の公表の行と、二次電圧のほかの全列が同じか（便 §0-1）
        ps = [p for p in prev_rows if p["group"] == a["group"] and p["no"] == a["no"]]
        if len(ps) != 1:
            errs.append(f"{slug}: 8/17 の公表の行が {len(ps)} 行")
        else:
            p = ps[0]
            for k in ("name", "voltage_primary_kv", "units", "capacity_total_mw", "cap_operational_mw", "op_constraint",
                      "forecast_flow_mw", "cap_avail_mw", "cap_avail_upper_mw", "n1_raw", "n1_capacity_mw", "oc_raw",
                      "text_self", "text_upper", "text_notes"):
                x, y = p.get(k), r.get(k)
                same = num_eq(x, y) if isinstance(x, (int, float)) or isinstance(y, (int, float)) else (x or "") == (y or "")
                if not same:
                    if VOLT_ROW_KNOWN_DIFF.get(slug, {}).get(k) == (x, y):
                        print(f"  {slug}: 8/17 の公表と {k} が違う {x!r}→{y!r}（12/16 の裁定で許す）")
                        continue
                    errs.append(f"{slug}: 8/17 の公表と {k} が違う {x!r}→{y!r}")
        pairs.append((bs[0], r))
    others_new = [r for r in unmatched_new if not any(r["group"] == a["group"] and r["no"] == a["no"] for a in VOLT_ADOPT.values())]
    others_removed = [b for b in removed if b["slug"] not in VOLT_ADOPT]
    if others_new or others_removed:
        errs.append(f"新規 {len(others_new)}・消滅 {len(others_removed)}（裁定の外）")
    rn = {x["slug"]: (x["old_external_id"], x["new_external_id"]) for x in renumber}
    if rn != RENUMBER_ADOPT:
        errs.append(f"No. の振り直しが裁定と違う: {rn}")
    if len(matched) != EXPECT_PLAN["matched"] or len(pairs) != EXPECT_PLAN["pairs"]:
        errs.append(f"マッチ {len(matched)}・対 {len(pairs)}")
    if len({b["slug"] for b, r in pairs}) != len(pairs) or len({id(r) for b, r in pairs}) != len(pairs):
        errs.append("対が 1 対 1 でない")

    iso = lambda d: f"{d}T00:00:00.000Z"  # noqa: E731
    updates, cnt, trans = [], Counter(), Counter()
    dec, inc, zeroed, n1_kept, oc_clear_names, display_changed = [], [], [], [], [], []
    tdiff = Counter()
    space_only = []
    for b, r in pairs:
        rb = raw[b["slug"]]
        patch, changed = {}, []
        for k in NUMS:
            ov, nv = rb.get(k), r.get(k)
            if nv is None:
                if ov is not None:
                    errs.append(f"{b['slug']}: {k} が公表で「―」なのに現値 {ov}（dry run では 0）")
                continue
            if ov is None or not num_eq(ov, nv):
                patch[k] = _num(nv)
                changed.append(k)
        if (rb.get("op_constraint") or None) != (r.get("op_constraint") or None):
            if r.get("op_constraint") is None:
                errs.append(f"{b['slug']}: 制約要因が公表で「―」なのに現値 {rb.get('op_constraint')!r}")
            else:
                patch["op_constraint"] = r["op_constraint"]
                changed.append("op_constraint")
        if r.get("n1_eligible") is None:
            n1_kept.append(b["slug"])
        elif bool(rb.get("n1_eligible")) != r["n1_eligible"]:
            patch["n1_eligible"] = r["n1_eligible"]
            changed.append("n1_eligible")
        # 裁定 3: 出力制御の可能性
        if r["oc_raw"] != "有り" and (r["oc_raw"] or "").strip() not in DASH_TEXT:
            errs.append(f"{b['slug']}: 出力制御の可能性が想定外の値 {r['oc_raw']!r}")
        oc_new = ["有り"] if r["oc_raw"] == "有り" else []
        oc_cur = rb.get("oc_possibility") or []
        if oc_cur != oc_new:
            patch["oc_possibility"] = oc_new
            changed.append("oc_possibility")
            if oc_new:
                cnt["oc_add"] += 1
            else:
                cnt["oc_clear"] += 1
                oc_clear_names.append(b.get("name") or "")
        # 裁定 4: 対象設備 2 欄（公表の文字のまま）
        for rk, bk in (("text_self", "oc_target_self"), ("text_upper", "oc_target_upper")):
            new, cur = _txt(r.get(rk)), _txt(rb.get(bk))
            if rk == "text_self" and new not in (None, "対象"):
                errs.append(f"{b['slug']}: 当該設備が想定外の値 {new!r}")
            if tnorm(r.get(rk)) != tnorm(rb.get(bk)) and b["slug"] not in VOLT_ADOPT:
                tdiff[rk] += 1
            if new != cur:
                patch[bk] = new
                changed.append(bk)
                trans[f"{bk}:" + ("空→値" if cur is None else ("値→空" if new is None else "値→別の値"))] += 1
                if new is not None and cur is not None and re.sub(r" ", "", cur) == new:
                    space_only.append(b["slug"]) if bk == "oc_target_upper" else errs.append(f"{b['slug']}: 当該設備の空白だけの違い")
        # 裁定 1・2: 電圧・external_id
        if b["slug"] in VOLT_ADOPT:
            patch["voltage_secondary_kv"] = _num(VOLT_ADOPT[b["slug"]]["kv2_new"])
            changed.append("voltage_secondary_kv")
        elif not (num_eq(rb.get("voltage_primary_kv"), r["voltage_primary_kv"]) and num_eq(rb.get("voltage_secondary_kv"), r["voltage_secondary_kv"])):
            errs.append(f"{b['slug']}: 電圧が裁定の外で違う")
        if rb.get("external_id") != r["external_id"]:
            if b["slug"] not in VOLT_ADOPT and b["slug"] not in RENUMBER_ADOPT:
                errs.append(f"{b['slug']}: external_id が裁定の外で違う")
            patch["external_id"] = r["external_id"]
            changed.append("external_id")
        if (rb.get("name") or "") != (r.get("name") or ""):
            errs.append(f"{b['slug']}: 名称が違う {rb.get('name')!r}→{r.get('name')!r}")
        patch["last_updated"] = iso(meta_to_iso(r["src_meta"]))
        patch["fetched_at"] = iso(fetched_on)
        patch["source_url"] = f"{BASE_URL}/zip/sys_capa_{r['group']}.zip"
        for c in changed:
            cnt[c] += 1
        o, n = rb.get("cap_avail_mw"), r.get("cap_avail_mw")
        if o is not None and n is not None and not num_eq(o, n):
            rec = {"slug": b["slug"], "name": b.get("name"), "old": _num(o), "new": _num(n), "delta": round(n - o, 6)}
            (dec if n < o else inc).append(rec)
            if n == 0:
                zeroed.append(rec)
        val = set(changed) & set(NUMS + ["op_constraint", "n1_eligible"])
        if set(changed) - {"external_id"} and (val or set(changed) & {"voltage_secondary_kv", "oc_possibility", "oc_target_self", "oc_target_upper"}):
            display_changed.append(b["slug"])
        updates.append({"slug": b["slug"], "id": rb["id"], "patch": patch, "changed": changed,
                        "before": {k: v for k, v in rb.items() if k not in PLAN_META}})
    dec.sort(key=lambda x: (x["delta"], x["slug"]))
    inc.sort(key=lambda x: (-x["delta"], x["slug"]))
    value_changed = sum(1 for u in updates if set(u["changed"]) & set(NUMS + ["op_constraint", "n1_eligible"]))
    fin = lambda u, k: u["patch"][k] if k in u["patch"] else u["before"].get(k)  # noqa: E731
    n1_ok = sum(1 for u in updates if fin(u, "n1_eligible") is True)
    got = {"pairs": len(pairs), "matched": len(matched), "value_changed": value_changed, "n1_ok_after": n1_ok,
           "n1_kept": len(n1_kept), "oc_add": cnt["oc_add"], "oc_clear": cnt["oc_clear"],
           "oc_yes_after": sum(1 for u in updates if fin(u, "oc_possibility") == ["有り"]),
           "avail_dec": len(dec), "avail_zeroed": len(zeroed), "avail_inc": len(inc),
           "avail_positive_after": sum(1 for u in updates if (fin(u, "cap_avail_mw") or 0) > 0),
           "voltage": cnt["voltage_secondary_kv"], "external_id": cnt["external_id"],
           "text_self_tnorm_diff": tdiff["text_self"], "text_upper_tnorm_diff": tdiff["text_upper"],
           "write_self": cnt["oc_target_self"], "write_upper": cnt["oc_target_upper"],
           "write_upper_space_only": len(space_only), "write_upper_counted": cnt["oc_target_upper"] - len(space_only),
           **{k: cnt[k] for k in NUMS + ["op_constraint", "n1_eligible"]}}
    for k, v in got.items():
        if EXPECT_PLAN[k] != v:
            errs.append(f"{k}: 計画 {v} ≠ dry run {EXPECT_PLAN[k]}")
    if set(oc_clear_names) != {f"{x}変電所" for x in OC_CLEAR_NAMES} and set(oc_clear_names) != OC_CLEAR_NAMES:
        errs.append(f"出力制御 有り→空 の名称が裁定と違う: {sorted(oc_clear_names)}")
    if errs and strict:
        raise SystemExit("想定の外のため計画を作らない:\n  " + "\n  ".join(errs[:40]))
    if errs:
        print("\n=== emit-plan（--no-expect）: 想定の外（止めずに一覧・この計画は本実行に使わない） ===\n  " + "\n  ".join(errs[:60]))
    lu = Counter(u["patch"]["last_updated"][:10] for u in updates)
    plan = {"generated": str(date.today()), "area": "北海道", "prefix": "hkd-", "endpoint": "substations",
            "fetched_on": fetched_on,
            "ruling": "02_計画・運営/検証記録_BZ北海道_CA北陸dry-run_確かめと裁定_2026-12-16_ユウ.md（便 §0 の 1〜7）",
            "expected": {"updates": len(updates), "creates": 0, "n1_ok_after": n1_ok, **got,
                         "display_changed": len(display_changed),
                         "date_only_or_meta": sum(1 for u in updates if not u["changed"]),
                         "by_field": dict(cnt), "text_transitions": dict(trans),
                         "last_updated_after": dict(sorted(lu.items(), reverse=True))},
            "n1_undetermined_kept": n1_kept, "oc_cleared_names": sorted(oc_clear_names),
            "avail_decreased": dec, "avail_increased": inc, "avail_zeroed": zeroed,
            "display_changed_slugs": display_changed, "upper_space_only_slugs": space_only,
            "not_expected": errs, "strict": strict,
            "updates": updates, "creates": []}
    Path(plan_out).write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    print(f"\n=== emit-plan: PATCH {len(updates)}（値 {value_changed}・画面の値が変わる {len(display_changed)}）・N-1 可 {n1_ok}")
    print(f"  列ごとの変化 {dict(cnt)}")
    print(f"  文字の欄の変化 {dict(trans)}")
    print(f"  空容量 減 {len(dec)}（ゼロ化 {[z['name'] for z in zeroed]}）・増 {len(inc)}・プラス {got['avail_positive_after']}・有り {got['oc_yes_after']}")
    print(f"  last_updated {dict(lu)}")
    print(f"  -> {plan_out}")


if __name__ == "__main__":
    main()
