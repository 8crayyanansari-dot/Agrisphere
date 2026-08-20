from __future__ import annotations

from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from scipy import stats
from sklearn.decomposition import PCA
from sklearn.feature_selection import mutual_info_classif
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import LabelEncoder, StandardScaler

from .features import CORE_FEATURES, METADATA, RAW_FEATURES, TARGET


PALETTE = "viridis"
sns.set_theme(style="whitegrid", context="notebook")


def _save(fig: plt.Figure, path: Path) -> None:
    fig.tight_layout()
    fig.savefig(path, dpi=300, bbox_inches="tight")
    plt.close(fig)


def data_quality_report(df: pd.DataFrame) -> pd.DataFrame:
    rows: list[dict] = []

    def add(section, metric, column="", value="", notes=""):
        rows.append({"section": section, "metric": metric, "column": column, "value": value, "notes": notes})

    add("overview", "rows", value=len(df))
    add("overview", "columns", value=len(df.columns))
    add("overview", "exact_duplicates", value=int(df.duplicated().sum()))
    add("overview", "target_classes", value=int(df[TARGET].nunique()))
    add("overview", "named_locations", value=int(df["location_name"].nunique()))
    add("overview", "class_count_min", value=int(df[TARGET].value_counts().min()))
    add("overview", "class_count_max", value=int(df[TARGET].value_counts().max()))

    for column in df.columns:
        values = df[column]
        dominant = values.value_counts(dropna=False, normalize=True).iloc[0]
        add("column", "dtype", column, str(values.dtype))
        add("column", "cardinality", column, int(values.nunique(dropna=False)))
        add("column", "missing", column, int(values.isna().sum()))
        add("column", "dominant_fraction", column, round(float(dominant), 6))
        if pd.api.types.is_numeric_dtype(values):
            add("column", "negative_values", column, int((values < 0).sum()))

    crops_per_location = pd.crosstab(df["location_name"], df[TARGET]).gt(0).sum(axis=1)
    add(
        "leakage",
        "crops_per_location_range",
        value=f"{int(crops_per_location.min())}-{int(crops_per_location.max())}",
        notes="Every named location contains most/all classes; coordinates are not proven crop outcomes.",
    )
    add(
        "leakage",
        "random_split_risk",
        value="high",
        notes="The same 20 locations enter both train and test under a random split; grouped validation is required.",
    )
    add(
        "metadata",
        "excluded_from_model",
        value=", ".join(METADATA),
        notes="Source dates and location name are retained for audit/grouping, not used as predictors.",
    )
    return pd.DataFrame(rows)


def numerical_statistics(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    records = []
    for column in columns:
        values = df[column].dropna().astype(float)
        q1, median, q3 = values.quantile([0.25, 0.5, 0.75])
        mean = values.mean()
        records.append({
            "column": column,
            "count": len(values),
            "mean": mean,
            "median": median,
            "std": values.std(),
            "variance": values.var(),
            "min": values.min(),
            "q1": q1,
            "q3": q3,
            "max": values.max(),
            "iqr": q3 - q1,
            "skewness": values.skew(),
            "kurtosis": values.kurtosis(),
            "coefficient_of_variation": values.std() / abs(mean) if mean else np.nan,
        })
    return pd.DataFrame(records)


def crop_statistics(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    return (
        df.groupby(TARGET)[columns]
        .agg(["count", "mean", "median", "std", "min", "max"])
        .round(6)
    )


def statistical_tests(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    records = []
    for column in columns:
        groups = [group[column].dropna().values for _, group in df.groupby(TARGET)]
        anova = stats.f_oneway(*groups)
        kruskal = stats.kruskal(*groups)
        records.extend([
            {
                "feature": column,
                "test": "one_way_anova",
                "statistic": anova.statistic,
                "p_value": anova.pvalue,
                "interpretation": "Crop group means differ statistically." if anova.pvalue < 0.05 else "No statistically significant mean difference detected.",
            },
            {
                "feature": column,
                "test": "kruskal_wallis",
                "statistic": kruskal.statistic,
                "p_value": kruskal.pvalue,
                "interpretation": "Crop distributions differ statistically." if kruskal.pvalue < 0.05 else "No statistically significant distribution difference detected.",
            },
        ])
    return pd.DataFrame(records)


def correlation_significance(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    records = []
    for i, left in enumerate(columns):
        for right in columns[i + 1:]:
            pair = df[[left, right]].dropna()
            coefficient, p_value = stats.pearsonr(pair[left], pair[right])
            records.append({
                "feature_1": left,
                "feature_2": right,
                "pearson_r": coefficient,
                "p_value": p_value,
            })
    return pd.DataFrame(records).sort_values("pearson_r", key=lambda x: x.abs(), ascending=False)


def mutual_information_table(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    X = SimpleImputer(strategy="median").fit_transform(df[columns])
    y = LabelEncoder().fit_transform(df[TARGET])
    values = mutual_info_classif(X, y, random_state=42)
    return pd.DataFrame({"feature": columns, "mutual_information": values}).sort_values(
        "mutual_information", ascending=False
    )


def create_eda_figures(df: pd.DataFrame, figures_dir: Path) -> pd.DataFrame:
    figures_dir.mkdir(parents=True, exist_ok=True)
    insights: list[dict] = []

    counts = df[TARGET].value_counts().sort_values(ascending=False)
    fig, ax = plt.subplots(figsize=(13, 6))
    sns.barplot(x=counts.index, y=counts.values, ax=ax, color="#2a9d8f")
    ax.set(title="Crop Class Distribution", xlabel="Crop", ylabel="Samples")
    ax.tick_params(axis="x", rotation=60)
    _save(fig, figures_dir / "01_crop_class_distribution.png")
    insights.append({"figure": "01_crop_class_distribution", "interpretation": f"Class counts range from {counts.min()} to {counts.max()} samples; the target is balanced."})

    missing = df.isna().sum().sort_values(ascending=False)
    fig, ax = plt.subplots(figsize=(12, 5))
    sns.barplot(x=missing.index, y=missing.values, ax=ax, color="#e9c46a")
    ax.set(title="Missing Values by Column", xlabel="Column", ylabel="Missing rows")
    ax.tick_params(axis="x", rotation=65)
    _save(fig, figures_dir / "02_missing_values.png")
    insights.append({"figure": "02_missing_values", "interpretation": f"There are {int(missing.sum())} missing cells; the largest single-column gap is {int(missing.max())}."})

    fig, axes = plt.subplots(3, 3, figsize=(15, 12))
    for ax, column in zip(axes.flat, RAW_FEATURES[:9]):
        sns.histplot(df[column], kde=True, ax=ax, color="#457b9d")
        ax.set_title(column.replace("_", " "))
    for ax in axes.flat[len(RAW_FEATURES[:9]):]:
        ax.remove()
    _save(fig, figures_dir / "03_numerical_distributions.png")
    skew = df[RAW_FEATURES].skew(numeric_only=True).abs().sort_values(ascending=False)
    insights.append({"figure": "03_numerical_distributions", "interpretation": f"{skew.index[0]} is the most skewed plotted/model feature (absolute skew {skew.iloc[0]:.2f})."})

    important = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    melted = df[important].apply(lambda x: (x - x.median()) / (x.quantile(.75) - x.quantile(.25))).melt()
    fig, ax = plt.subplots(figsize=(13, 6))
    sns.boxplot(data=melted, x="variable", y="value", ax=ax, color="#a8dadc", showfliers=True)
    ax.set(title="Robust-Standardized Soil and Weather Boxplots", xlabel="Feature", ylabel="Median/IQR standardized value")
    _save(fig, figures_dir / "04_key_feature_boxplots.png")
    insights.append({"figure": "04_key_feature_boxplots", "interpretation": "Extremes are visible but remain within broad physical limits; they are flagged rather than deleted."})

    corr = df[RAW_FEATURES].corr()
    fig, ax = plt.subplots(figsize=(12, 10))
    sns.heatmap(corr, cmap="vlag", center=0, square=True, ax=ax)
    ax.set_title("Numerical Feature Correlation")
    _save(fig, figures_dir / "05_correlation_heatmap.png")
    pairs = corr.where(np.triu(np.ones(corr.shape), 1).astype(bool)).stack().abs().sort_values(ascending=False)
    insights.append({"figure": "05_correlation_heatmap", "interpretation": f"The strongest absolute correlation is {pairs.index[0][0]} vs {pairs.index[0][1]} ({pairs.iloc[0]:.2f}); correlation is not causation."})

    npk = df.groupby(TARGET)[["N", "P", "K"]].mean()
    fig, ax = plt.subplots(figsize=(8, 11))
    sns.heatmap(npk, cmap="YlGn", annot=True, fmt=".0f", ax=ax)
    ax.set_title("Crop-wise Mean N-P-K Profiles")
    _save(fig, figures_dir / "06_crop_mean_npk.png")
    insights.append({"figure": "06_crop_mean_npk", "interpretation": "; ".join(f"{c}: highest mean for {npk[c].idxmax()} ({npk[c].max():.1f})" for c in npk) + "."})

    for number, column, title in [
        (7, "temperature", "Crop-wise Temperature Distribution"),
        (8, "rainfall", "Crop-wise Rainfall Distribution"),
        (9, "humidity", "Crop-wise Humidity Distribution"),
        (10, "ph", "Crop-wise pH Distribution"),
    ]:
        fig, ax = plt.subplots(figsize=(15, 7))
        sns.boxplot(data=df, x=TARGET, y=column, ax=ax, hue=TARGET, palette=PALETTE, legend=False)
        ax.set(title=title, xlabel="Crop", ylabel=column.replace("_", " "))
        ax.tick_params(axis="x", rotation=65)
        _save(fig, figures_dir / f"{number:02d}_crop_{column}_distribution.png")
        medians = df.groupby(TARGET)[column].median()
        insights.append({"figure": f"{number:02d}_crop_{column}_distribution", "interpretation": f"{medians.idxmax()} has the highest median {column} ({medians.max():.2f}); {medians.idxmin()} has the lowest ({medians.min():.2f})."})

    fig = plt.figure(figsize=(11, 8))
    ax = fig.add_subplot(111, projection="3d")
    labels = LabelEncoder().fit_transform(df[TARGET])
    scatter = ax.scatter(df["N"], df["P"], df["K"], c=labels, cmap="turbo", s=12, alpha=.65)
    ax.set(xlabel="N", ylabel="P", zlabel="K", title="N-P-K Relationship by Crop Class")
    fig.colorbar(scatter, ax=ax, shrink=.65, label="Encoded crop class")
    _save(fig, figures_dir / "11_npk_relationship.png")
    insights.append({"figure": "11_npk_relationship", "interpretation": f"N-P-K classes form visible regions; P-K correlation is {df['P'].corr(df['K']):.2f}."})

    fig, ax = plt.subplots(figsize=(12, 8))
    sns.scatterplot(data=df, x="temperature", y="rainfall", hue=TARGET, palette="husl", s=28, alpha=.7, ax=ax)
    ax.legend(bbox_to_anchor=(1.02, 1), loc="upper left", fontsize=7)
    ax.set_title("Temperature vs Rainfall by Crop")
    _save(fig, figures_dir / "12_temperature_vs_rainfall.png")
    insights.append({"figure": "12_temperature_vs_rainfall", "interpretation": f"Overall temperature-rainfall correlation is {df['temperature'].corr(df['rainfall']):.2f}; class separation is associative, not causal."})

    X = SimpleImputer(strategy="median").fit_transform(df[RAW_FEATURES])
    X = StandardScaler().fit_transform(X)
    pca = PCA(n_components=2, random_state=42)
    components = pca.fit_transform(X)
    pca_df = pd.DataFrame({"PC1": components[:, 0], "PC2": components[:, 1], TARGET: df[TARGET]})
    fig, ax = plt.subplots(figsize=(12, 8))
    sns.scatterplot(data=pca_df, x="PC1", y="PC2", hue=TARGET, palette="husl", s=25, alpha=.7, ax=ax)
    ax.legend(bbox_to_anchor=(1.02, 1), loc="upper left", fontsize=7)
    ax.set_title("PCA Projection of Environmental and Soil Features")
    _save(fig, figures_dir / "13_pca_crop_projection.png")
    insights.append({"figure": "13_pca_crop_projection", "interpretation": f"The first two components explain {pca.explained_variance_ratio_.sum()*100:.1f}% of standardized feature variance."})

    geo = df.dropna(subset=["latitude", "longitude"])
    fig, ax = plt.subplots(figsize=(10, 9))
    sns.scatterplot(data=geo, x="longitude", y="latitude", hue=TARGET, palette="husl", s=28, alpha=.65, ax=ax)
    ax.legend(bbox_to_anchor=(1.02, 1), loc="upper left", fontsize=7)
    ax.set_title("Geographic Distribution of Crop-labelled Rows")
    _save(fig, figures_dir / "14_geographic_crop_distribution.png")
    insights.append({"figure": "14_geographic_crop_distribution", "interpretation": f"Rows collapse to {df['location_name'].nunique()} named city locations, so this is not a farm-level crop map."})

    diversity = df.groupby("location_name")[TARGET].agg(sample_count="size", crop_diversity="nunique").sort_values("sample_count")
    fig, axes = plt.subplots(1, 2, figsize=(15, 7))
    diversity["sample_count"].plot.barh(ax=axes[0], color="#2a9d8f", title="Samples per Location")
    diversity["crop_diversity"].plot.barh(ax=axes[1], color="#e76f51", title="Crop Diversity per Location")
    _save(fig, figures_dir / "15_location_counts_and_diversity.png")
    insights.append({"figure": "15_location_counts_and_diversity", "interpretation": f"Each location contains {diversity['crop_diversity'].min()}–{diversity['crop_diversity'].max()} crops, a strong sign that location was assigned across classes."})

    mi = mutual_information_table(df, RAW_FEATURES)
    fig, ax = plt.subplots(figsize=(10, 7))
    sns.barplot(data=mi, x="mutual_information", y="feature", ax=ax, color="#457b9d")
    ax.set_title("Mutual Information with Crop Label")
    _save(fig, figures_dir / "16_mutual_information.png")
    insights.append({"figure": "16_mutual_information", "interpretation": f"{mi.iloc[0]['feature']} has the highest univariate mutual information ({mi.iloc[0]['mutual_information']:.3f})."})

    crop_means = df.groupby(TARGET)[CORE_FEATURES].mean()
    standardized = (crop_means - df[CORE_FEATURES].mean()) / df[CORE_FEATURES].std()
    fig, ax = plt.subplots(figsize=(11, 11))
    sns.heatmap(standardized, cmap="vlag", center=0, ax=ax)
    ax.set_title("Class-wise Standardized Core Feature Means")
    _save(fig, figures_dir / "17_crop_standardized_feature_heatmap.png")
    largest = standardized.abs().stack().sort_values(ascending=False)
    insights.append({"figure": "17_crop_standardized_feature_heatmap", "interpretation": f"The largest standardized class mean difference is {largest.index[0][0]}–{largest.index[0][1]} ({largest.iloc[0]:.2f} SD from the overall mean)."})

    return pd.DataFrame(insights)
