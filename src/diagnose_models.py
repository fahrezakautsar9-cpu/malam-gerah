"""Post-hoc error analysis of v1 and candidate screening restricted to 2023.

Runs offline. Never refits v1, evaluates new candidates on v1 test dates, or
changes the dashboard package. See reports/MODEL_DIAGNOSIS.md for context.
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from evaluation import counts, paired_summary, probability_metrics, selected, tie_key
from protocol_settings import CFG

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reports" / "tables" / "diagnosis"
MODELS = ("A", "B")


def previous_margin(data, thresholds):
    # The night of January 1 is compared to January's reference, its lag to December's.
    yesterday = (data.date - pd.Timedelta(days=1)).dt.month
    return data.previous_strict - yesterday.map(thresholds)


def audit_v1(summary, thresholds):
    calendar = pd.read_csv(ROOT / "dashboard_data/nights.csv", parse_dates=["date"])
    result, valid = paired_summary(calendar, 0.10)
    assert result == summary["fixed_budget"]
    valid["lag_margin"] = previous_margin(valid, thresholds)
    valid["transition"] = valid.lag_margin.le(0)
    rows = []
    for name, g in [*valid.groupby("year"), ("total", valid)]:
        k = int(g.chosen_B.sum())
        for model in MODELS:
            score = g[f"score_{model}"]
            chosen = g[f"chosen_{model}"]
            caught = chosen & g.y.eq(1)
            daily = counts(g.y, g[f"signal_{model}"])
            rows.append(dict(year=name, model=model, **probability_metrics(g.y, score),
                             avg_score=score.mean(), events=g.y.sum(), k=k, tp=caught.sum(),
                             prev_normal_events=(g.transition & g.y.eq(1)).sum(),
                             prev_normal_caught=(g.transition & caught).sum(),
                             prev_high_caught=(~g.transition & caught).sum(),
                             daily_tp=daily["tp"], daily_fp=daily["fp"]))
    pd.DataFrame(rows).to_csv(OUT / "v1_by_year.csv", index=False)
    e = valid[valid.y.eq(1)].copy()
    e["missed_both"] = ~e.chosen_A & ~e.chosen_B
    assert e.missed_both.sum() == result["both_missed"]
    e[["date", "lag_margin", "transition", "target_strict", "threshold", "chosen_A",
       "chosen_B", "missed_both"]].to_csv(OUT / "v1_events.csv", index=False)
    comparison = valid.assign(score_A=valid.lag_margin)
    persistence, _ = paired_summary(comparison, 0.1)
    baseline = json.loads((ROOT / "reports/tables/baselines.json").read_text("utf8"))
    assert persistence["A"] == baseline["persistence_selection"]


def audit_reporting(thresholds):
    """Compare event rates with a common report type at the same three clock hours."""
    folder = ROOT / "data" / "processed"
    station = CFG["station"]
    h = pd.read_parquet(folder / f"hourly_{station}.parquet")
    h = h[h.night_date.dt.year.between(2019, 2025)].copy()
    d = pd.read_parquet(folder / f"nightly_{station}.parquet").set_index("date")
    d = d.loc["2019":"2025"].copy()
    fm12 = h.temperature_Report_Type.eq("FM12")
    assert h.temperature_Report_Type.eq(h.dew_point_temperature_Report_Type).all()
    types = pd.crosstab(h.night_date.dt.to_period("M"), h.temperature_Report_Type)
    types.to_csv(OUT / "night_report_types.csv")
    anchors = h[fm12 & h.hour.isin([22, 1, 4])]
    assert not anchors.duplicated(["night_date", "hour"]).any()
    a = anchors.groupby("night_date").thi.agg(["mean", "size"])
    d["anchor_thi"] = a["mean"].where(a["size"].eq(3))
    ref = d.loc["2019":"2022"].groupby("month").anchor_thi
    assert ref.count().min() >= 100
    d["anchor_hot"] = d.anchor_thi.gt(d.month.map(ref.quantile(.9)))
    d["original_hot"] = d.target_strict.gt(d.month.map(thresholds))
    shared = d[d.paired & d.anchor_thi.notna()]
    summary = shared.groupby("year").agg(
        same_dates=("month", "size"), original_events=("original_hot", "sum"),
        anchor_events=("anchor_hot", "sum"), original_rate=("original_hot", "mean"),
        anchor_rate=("anchor_hot", "mean"))
    summary["fm12_share_all_valid_slots"] = fm12.groupby(h.night_date.dt.year).mean()
    summary.to_csv(OUT / "report_sensitivity.csv")


def block_intervals(frame, columns, reference, days=14):
    # Resample the entire 2023 calendar, then re-rank each model on shared dates.
    values = frame[["y", "tie", *columns]].to_numpy(dtype=float)
    rng = np.random.default_rng(CFG["seed"] + days)
    deltas = []
    for _ in range(CFG["bootstrap_repetitions"]):
        starts = rng.integers(0, len(values) - days + 1, int(np.ceil(len(values) / days)))
        indices = (starts[:, None] + np.arange(days)).ravel()[:len(values)]
        block = values[indices]
        block = block[np.isfinite(block).all(axis=1)]
        k = int(np.floor(len(block) * 0.1))
        if not k:
            continue
        hits = [block[selected(s, block[:, 1], 0.1), 0].sum() for s in block[:, 2:].T]
        deltas.append(100 * (np.array(hits) - np.array(hits)[reference]) / k)
    assert len(deltas) == CFG["bootstrap_repetitions"]
    return np.quantile(deltas, [.025, .975], axis=0).T


def screen_on_validation(summary, thresholds):
    src = ROOT / f"data/processed/nightly_{CFG['station']}.parquet"
    d = pd.read_parquet(src, filters=[("year", ">=", 2019), ("year", "<=", 2023)])
    assert d.year.max() == 2023 and d.date.diff().dropna().eq(pd.Timedelta(days=1)).all()
    fitting = d.year.le(2022) & d.paired
    valid = d.year.eq(2023) & d.paired
    reference = d[d.year.le(2022)].groupby("month").target_strict.quantile(.9)
    np.testing.assert_allclose(reference, thresholds.reindex(reference.index))
    d["y"] = d.target_strict.gt(d.month.map(reference)).astype(float).where(d.paired)
    d["tie"] = d.night_id.map(tie_key)
    d["sin_month"] = np.sin(2 * np.pi * d.month / 12)
    d["cos_month"] = np.cos(2 * np.pi * d.month / 12)
    d["previous"] = d.previous_strict
    d["afternoon_t"] = d.t_16
    d["afternoon_td"] = d.td_16
    d["lag_margin"] = previous_margin(d, reference)
    for hour in (12, 14, 16):
        time = pd.to_datetime(d[f"time_{hour}"], utc=True).dt.tz_convert("Asia/Jakarta")
        cutoff = (d.date + pd.Timedelta(hours=hour)).dt.tz_localize("Asia/Jakarta")
        assert (cutoff - time).dropna().between(pd.Timedelta(0), pd.Timedelta(minutes=30)).all()
    for hour in (12, 14):
        # Only auxiliary differences use training medians. Do not fill any targets.
        diff = d.t_16 - d[f"t_{hour}"]
        assert diff[valid].notna().all()
        d[f"change_{hour}"] = diff.fillna(diff[fitting].median())
    for field in ("afternoon_t", "afternoon_td"):
        mean = d[fitting].groupby("month")[field].mean()
        d[f"{field}_anomaly"] = d[field] - d.month.map(mean)
    changes = ["change_12", "change_14"]
    core = ["sin_month", "cos_month", "previous", "afternoon_t"]
    centered = ["sin_month", "cos_month", "lag_margin", "afternoon_t_anomaly"]
    experiments = [("v1", core, "afternoon_td"),
                   ("trend", core + changes, "afternoon_td"),
                   ("trend_seasonal", centered + changes, "afternoon_td_anomaly")]
    columns, rows = [], []
    for name, common, humidity in experiments:
        for label in MODELS:
            col = f"{name}_{label}"
            features = common + ([humidity] if label == "B" else [])
            if name == "v1":
                model = joblib.load(ROOT / f"models/primary_{label}.joblib")
                assert features == summary["diagnostics"][label]["features"]
            else:
                model = make_pipeline(StandardScaler(), LogisticRegression(
                    alpha=1 / CFG["logistic_C"], max_iter=1000, random_state=CFG["seed"]))
                model.fit(d.loc[fitting, features], d.loc[fitting, "y"])
            p = model.predict_proba(d.loc[valid, features])[:, 1]
            d.loc[valid, col] = p
            columns.append(col)
            g = d[valid]
            chosen = selected(p, g.tie, .1)
            metrics = probability_metrics(g.y, p)
            if name == "v1":
                for key, value in summary["diagnostics"][label]["validation"].items():
                    np.testing.assert_allclose(metrics[key], value)
            captured = g.y.eq(1) & chosen
            rows.append(dict(model=col, train_n=int(fitting.sum()), **(metrics | counts(g.y, chosen)),
                             prev_normal_events=(g.y.eq(1) & g.lag_margin.le(0)).sum(),
                             prev_normal_caught=(captured & g.lag_margin.le(0)).sum()))
    evaluation = d[d.year.eq(2023)]
    assert len(evaluation) == 365 and valid.sum() == 295
    ref = [0, 1] * len(experiments)
    data = pd.DataFrame(rows)
    data["delta_vs_v1_per100"] = (data.precision - data.precision.to_numpy()[ref]) * 100
    data[["lower", "upper"]] = block_intervals(evaluation, columns, ref)
    data.to_csv(OUT / "pilot_2023.csv", index=False)
    evaluation[["date", "y", "tie", *columns]].to_csv(OUT / "pilot_2023_scores.csv", index=False)
    print(data[["model","n","events","tp","prev_normal_caught","prev_normal_events","average_precision",
                "brier","delta_vs_v1_per100","lower","upper"]].round(4).to_string(index=False))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    summary = json.loads((ROOT / "dashboard_data/summary.json").read_text("utf8"))
    thresholds = pd.Series({int(k): v for k, v in summary["thresholds"].items()})
    audit_v1(summary, thresholds)
    audit_reporting(thresholds)
    screen_on_validation(summary, thresholds)
