# -*- coding: utf-8 -*-
"""
scripts/experimental/_common/verify_parser_guards_2701.py — grid 取込の前の直し便（2027-01-02・_QUEUE.md 248 行）の故障注入の試験

中国（chugoku/parse_chugoku_csv_2701.py）と東京（tepco/parse_tepco_csv_2701.py）に、わざと崩したデータを食わせて、
期待どおりに組む・分ける・止まることを確かめる。**microCMS には触らない**（baseline はローカルの JSON）。
崩したデータと出力は --work の下にだけ作る（リポの中には書かない・消さない）。

使い方（リポジトリ直下）:
  python -I -B -X utf8 scripts/experimental/_common/verify_parser_guards_2701.py --work <scratchpad の空のフォルダ> \\
      --chugoku-baseline scripts/experimental/chugoku/baseline_live_2611.json --tepco-baseline <scratchpad>/tepco_baseline.json

  --tepco-baseline は csv_2701（12/25 版）と組む今の baseline（fetch_baseline.py tpg- の GET）。中国は 10/28 版（zip_202611）と
  その時の baseline（baseline_live_2611.json）で試す（リポにある物だけで再現できる）。

試験（どれか 1 つでも期待と違えば exit 1）:
  C1 瀬戸田の入れ替え: 10/28 版の 広⑥S34-1 と S34-2 の No. を入れ替える → 2 件とも No. の振り直し（slug は電圧面どおり）・マッチの取り違え 0
  C2 同じ番号で電圧の違う 2 行: 既存の 1 行と同じ No.・同じ名前で電圧面だけ違う行を足す → 既存の行はそのまま組み、足した行は新規（落とさない・まとめない）
  C3 本当に新しい設備: 新しい No.・新しい名前の行を足す → 新規に出て requires_judgement に載る
  C4 #VALUE!: 運用容量を #VALUE! にする → 0 ではなく空（None）
  T1 本当に新しい設備（東京）: 新しい No.・新しい名前の行を足す → stop に載り、--emit-plan は計画を作らない（exit 1・「想定の外」）
  T2 baseline にある番号の再掲: 既存の番号の行をもう 1 行（ほかの地区の名前・運用容量 0・予想潮流 0）足す → 再掲として分けずに止める
  T3 #VALUE!（東京）: 12/25 版の 新岡部 の「#VALUE!」が non_numeric に出て、運用容量が None
  T4 値 0 の再掲（東京）: 12/25 版の 多摩の 13 行が「ほかの地区・基幹の設備の再掲（A …）」に分かれ、stop 0
  T5 列の並びの崩れ（東京）: 神奈川の見出しの「電圧」と「台数」を入れ替える → 止まる（exit 1・「列の並びが想定と違う」）
"""
import argparse, csv, io, json, shutil, subprocess, sys, zipfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
REPO = Path(__file__).resolve().parents[3]
EXP = REPO / "scripts" / "experimental"
PY = [sys.executable, "-I", "-B", "-X", "utf8"]
results = []


def check(name, ok, detail):
    results.append((name, bool(ok), detail))
    print(f"{'✓' if ok else '✗'} {name}: {detail}")


def rewrite_member(zpath, member_pred, fn, enc):
    """ZIP の中の 1 本の CSV を書き換える（ほかのメンバーはそのまま写す）。fn(rows) -> rows"""
    tmp = zpath.with_suffix(".tmp.zip")
    with zipfile.ZipFile(zpath) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        done = 0
        for info in zin.infolist():
            data = zin.read(info.filename)
            if member_pred(info.filename):
                rows = list(csv.reader(io.StringIO(data.decode(enc))))
                rows = fn(rows)
                buf = io.StringIO()
                csv.writer(buf, lineterminator="\r\n").writerows(rows)
                data = buf.getvalue().encode(enc)
                done += 1
            zout.writestr(info.filename, data)
    tmp.replace(zpath)
    if done != 1:
        raise SystemExit(f"{zpath.name}: 書き換えたメンバーが {done} 本（1 本の想定）")


def run(args, cwd=REPO):
    p = subprocess.run(PY + args, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, p.stdout + p.stderr


def chugoku(work, base):
    src0 = EXP / "chugoku" / "zip_202611"

    def case_dir(tag):
        d = work / f"chugoku_{tag}"
        d.mkdir(parents=True, exist_ok=False)
        for z in src0.glob("*.zip"):
            shutil.copy(z, d / z.name)
        return d

    def go(d, tag):
        out = work / f"chugoku_{tag}.json"
        code, log = run(["scripts/experimental/chugoku/parse_chugoku_csv_2701.py", "--src", str(d), "--baseline", str(base), "--out-json", str(out)])
        (work / f"chugoku_{tag}.log").write_text(log, encoding="utf-8")
        return code, (json.loads(out.read_text(encoding="utf-8")) if out.exists() else None)

    # 基準（崩さない）
    d = case_dir("base")
    code, R0 = go(d, "base")
    check("C0 崩さない 10/28 版", code == 0, f"exit {code}・マッチ {R0['counts']['matched']}・振り直し {R0['counts']['renumbered']}")

    # C1 瀬戸田の入れ替え
    d = case_dir("c1")
    def swap(rows):
        ix = {r[0].strip(): i for i, r in enumerate(rows) if r and r[0].strip() in ("広⑥S34-1", "広⑥S34-2")}
        if len(ix) != 2:
            raise SystemExit(f"C1: 瀬戸田の 2 行が見つからない {ix}")
        a, b = ix["広⑥S34-1"], ix["広⑥S34-2"]
        rows[a][0], rows[b][0] = "広⑥S34-2", "広⑥S34-1"
        return rows
    def has_setoda(name):
        return "_tr_" in name
    with zipfile.ZipFile(d / "csv_hiro.zip") as z:
        target = next(n for n in z.namelist() if "_tr_" in n and "広⑥S34-1" in z.read(n).decode("cp932"))
    rewrite_member(d / "csv_hiro.zip", lambda n: n == target, swap, "cp932")
    code, R = go(d, "c1")
    rp = {x["slug"]: (x["old_external_id"], x["new_external_id"], x["kv"]) for x in R["renumber_pairs"]}
    ok = (code == 0 and rp.get("egz-hiroshima-s340001-2") == ("energia_hiroshima_広⑥S34-1", "energia_hiroshima_広⑥S34-2", "110/6")
          and rp.get("egz-hiroshima-s340002-2") == ("energia_hiroshima_広⑥S34-2", "energia_hiroshima_広⑥S34-1", "110/22")
          and R["counts"]["matched"] == R0["counts"]["matched"] - 2 and R["counts"]["ambiguous"] == 0)
    check("C1 瀬戸田の入れ替え", ok, f"振り直し {rp}・マッチ {R0['counts']['matched']}→{R['counts']['matched']}")

    # C2 同じ番号で電圧の違う 2 行（既存の 1 行に、同じ No.・同じ名前で 66/22 の行を足す）
    d = case_dir("c2")
    picked = {}
    def add_other_voltage(rows):
        for i, r in enumerate(rows[2:], start=2):
            if len(r) >= 13 and r[2].strip() == "66" and r[3].strip() == "6" and r[0].strip():
                nr = list(r)
                # 多伎（12/25 版）と同じ形: 電圧面 66/22・値も違う（同名同値だと系列別ビューの再掲として除かれる＝別の試験になる）
                nr[3], nr[5], nr[6], nr[9] = "22", "14", "6", "6"
                picked.update(no=r[0].strip(), name=r[1].strip())
                rows.insert(i + 1, nr)
                return rows
        raise SystemExit("C2: 66/6 の行が見つからない")
    with zipfile.ZipFile(d / "csv_oka.zip") as z:
        target = sorted(n for n in z.namelist() if "_tr_" in n)[0]
    rewrite_member(d / "csv_oka.zip", lambda n: n == target, add_other_voltage, "cp932")
    code, R = go(d, "c2")
    eid = f"energia_okayama_{picked['no']}"
    newv = [x for x in R["new_records_detail"] if x["external_id"] == eid]
    sno = [x for x in R["same_no_other_voltage"] if x["external_id"] == eid]
    ok = (code == 0 and R["counts"]["matched"] == R0["counts"]["matched"] and R["counts"]["raw"] == R0["counts"]["raw"] + 1
          and len(newv) == 1 and newv[0]["kv"] == "66/22" and len(sno) == 1)
    check("C2 同じ番号で電圧の違う 2 行", ok, f"{eid} {picked['name']}: 新規 {[(x['kv']) for x in newv]}・番号で組まない {len(sno)}・マッチ {R['counts']['matched']}（基準 {R0['counts']['matched']}）・生データ {R0['counts']['raw']}→{R['counts']['raw']}")

    # C3 本当に新しい設備
    d = case_dir("c3")
    def add_new(rows):
        tmpl = next(r for r in rows[2:] if len(r) >= 13 and r[0].strip())
        nr = list(tmpl)
        nr[0], nr[1] = "岡⑨S99", "試験用新設変電所"
        rows.append(nr)
        return rows
    rewrite_member(d / "csv_oka.zip", lambda n: n == target, add_new, "cp932")
    code, R = go(d, "c3")
    hit = [x for x in R["new_records_detail"] if x["external_id"] == "energia_okayama_岡⑨S99"]
    ok = code == 0 and len(hit) == 1 and any("新規" in j for j in R["requires_judgement"])
    check("C3 本当に新しい設備（中国）", ok, f"新規 {[(x['external_id'], x['name']) for x in hit]}・requires_judgement {R['requires_judgement']}")

    # C4 #VALUE!（運用容量）
    d = case_dir("c4")
    val = {}
    def put_value_error(rows):
        for r in rows[2:]:
            if len(r) >= 13 and r[0].strip() and r[6].strip() not in ("", "-"):
                val.update(no=r[0].strip(), before=r[6].strip())
                r[6] = "#VALUE!"
                return rows
        raise SystemExit("C4: 行が見つからない")
    rewrite_member(d / "csv_oka.zip", lambda n: n == target, put_value_error, "cp932")
    spec_dir = str(EXP / "chugoku")
    sys.path.insert(0, spec_dir)
    import importlib.util
    spec = importlib.util.spec_from_file_location("c2701", EXP / "chugoku" / "parse_chugoku_csv_2701.py")
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    m.SRC = d
    _, rows, _, _ = m.load_zip_rows()
    r = next(x for x in rows if x["external_id"] == f"energia_okayama_{val['no']}")
    check("C4 #VALUE!（中国）", r["cap_operational_mw"] is None, f"{r['external_id']} 運用容量「{val['before']}」→「#VALUE!」→ {r['cap_operational_mw']!r}")


def tepco(work, base):
    src0 = EXP / "tepco" / "csv_2701"

    def case_dir(tag):
        d = work / f"tepco_{tag}"
        d.mkdir(parents=True, exist_ok=False)
        for z in src0.glob("*.zip"):
            shutil.copy(z, d / z.name)
        return d

    def go(d, tag, plan=False):
        out = work / f"tepco_{tag}"
        args = ["scripts/experimental/tepco/parse_tepco_csv_2701.py", "--src", str(d), "--baseline", str(base), "--out-dir", str(out)]
        if plan:
            args += ["--emit-plan", "--plan-out", str(out / "plan.json")]
        code, log = run(args)
        (work / f"tepco_{tag}.log").write_text(log, encoding="utf-8")
        rp = out / "tokyo-report.json"
        return code, log, (json.loads(rp.read_text(encoding="utf-8")) if rp.exists() else None)

    # 基準（崩さない 12/25 版）＝ T3・T4 と、計画が作れること
    d = case_dir("base")
    code, log, R0 = go(d, "base", plan=True)
    check("T0 崩さない 12/25 版（計画まで）", code == 0 and not R0["stop"], f"exit {code}・新規 {R0['counts']['new']}・stop {len(R0['stop'])}")
    nn = [x for x in R0["non_numeric"] if x["name"] == "新岡部"]
    nrow = [x for x in R0["new_rows_classified"] if x["name"] == "新岡部"]
    check("T3 #VALUE!（東京）", len(nn) == 1 and nn[0]["raw"] == "#VALUE!" and nrow and nrow[0]["cap_operational_mw"] is None,
          f"non_numeric {[(x['external_id'], x['column'], x['raw']) for x in nn]}・運用容量 {nrow[0]['cap_operational_mw'] if nrow else '—'}")
    tama = [x for x in R0["new_rows_classified"] if x["area"] == "tama"]
    okA = len(tama) == 13 and all(x["kind"] and x["kind"].startswith("ほかの地区・基幹の設備の再掲（A") for x in tama)
    check("T4 値 0 の再掲（多摩 13 行）", okA, f"{len(tama)} 行・分類 {sorted({x['kind'] for x in tama})}")

    # T1 本当に新しい設備（千葉の CSV に 1 行足す）
    d = case_dir("t1")
    def add_new(rows):
        tmpl = next(r for r in rows if r and r[0].startswith("変千葉県 66kV"))
        nr = list(tmpl)
        nr[0], nr[1] = "変千葉県 66kV 999", "試験用新設"
        rows.append(nr)
        return rows
    rewrite_member(d / "csv_yosochoryu_chiba.zip", lambda n: "hendensyo" in n, add_new, "utf-8-sig")
    code, log, R = go(d, "t1", plan=True)
    st = [x for x in (R or {}).get("stop", []) if x["external_id"] == "変千葉県 66kV 999"]
    check("T1 本当に新しい設備（東京）→ 止まる", code != 0 and "想定の外" in log and len(st) == 1,
          f"exit {code}・stop {[(x['external_id'], x['reason']) for x in st]}・計画 {'作られた' if (work / 'tepco_t1' / 'plan.json').exists() else '作られない'}")

    # T2 baseline にある番号の再掲（既存の番号の行をもう 1 行・ほかの地区の名前・運用容量 0・予想潮流 0）
    d = case_dir("t2")
    info = {}
    def add_dup_existing(rows):
        tmpl = next(r for r in rows if r and r[0].startswith("変千葉県 154kV"))
        nr = list(tmpl)
        nr[1], nr[2], nr[5], nr[10] = "戸田", "154/66", "0", "0"
        info.update(eid=nr[0].strip())
        rows.append(nr)
        return rows
    rewrite_member(d / "csv_yosochoryu_chiba.zip", lambda n: "hendensyo" in n, add_dup_existing, "utf-8-sig")
    code, log, R = go(d, "t2")
    st = [x for x in R["stop"] if x["external_id"] == info["eid"]]
    check("T2 baseline にある番号の行は再掲と見なさない → 止まる", len(st) == 1 and "baseline にある番号" in st[0]["reason"],
          f"{info['eid']} 戸田: stop {[(x['reason']) for x in st]}")

    # T5 列の並びの崩れ
    d = case_dir("t5")
    def swap_header(rows):
        for r in rows[:6]:
            if any(c.strip() == "変電所名" for c in r):
                i, j = r.index("電圧"), r.index("台数")
                r[i], r[j] = r[j], r[i]
                return rows
        raise SystemExit("T5: 見出しの行が無い")
    rewrite_member(d / "csv_yosochoryu_kanagawa.zip", lambda n: "hendensyo" in n, swap_header, "utf-8-sig")
    code, log, R = go(d, "t5")
    check("T5 列の並びの崩れ → 止まる", code != 0 and "列の並びが想定と違う" in log, f"exit {code}・{[l for l in log.splitlines() if '列の並び' in l][:1]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", required=True)
    ap.add_argument("--chugoku-baseline", default=str(EXP / "chugoku" / "baseline_live_2611.json"))
    ap.add_argument("--tepco-baseline", required=True)
    a = ap.parse_args()
    work = Path(a.work)
    work.mkdir(parents=True, exist_ok=True)
    if any(work.iterdir()):
        raise SystemExit(f"--work は空のフォルダにする（{work}）")
    chugoku(work, Path(a.chugoku_baseline))
    tepco(work, Path(a.tepco_baseline))
    ng = [n for n, ok, _ in results if not ok]
    print(f"\n[verify_parser_guards_2701] {len(results) - len(ng)}/{len(results)} 通過" + (f"・✗ {ng}" if ng else ""))
    sys.exit(1 if ng else 0)


if __name__ == "__main__":
    main()
