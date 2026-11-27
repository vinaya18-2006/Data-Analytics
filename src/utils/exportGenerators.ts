import { AnalyticsProject } from '../data/projectsData';

interface NotebookCell {
  cell_type: 'markdown' | 'code';
  metadata: Record<string, unknown>;
  source: string[];
  execution_count?: null;
  outputs?: unknown[];
}

function md(lines: string[]): NotebookCell {
  return {
    cell_type: 'markdown',
    metadata: {},
    source: lines.map((l, i) => (i < lines.length - 1 ? `${l}\n` : l)),
  };
}

function code(lines: string[]): NotebookCell {
  return {
    cell_type: 'code',
    execution_count: null,
    metadata: {},
    outputs: [],
    source: lines.map((l, i) => (i < lines.length - 1 ? `${l}\n` : l)),
  };
}

const PROJECT_NOTEBOOK_CELLS: Record<string, NotebookCell[]> = {
  'l1-p1-retail-eda': [
    code([
      'import pandas as pd',
      'import numpy as np',
      'import matplotlib.pyplot as plt',
      'import seaborn as sns',
      '',
      'sns.set_theme(style="whitegrid", palette="deep")',
      'df = pd.read_csv("retail_sales_dataset.csv")',
      'print("Shape:", df.shape)',
      'display(df.info())',
      'display(df.isnull().sum())',
    ]),
    md(['## 1. Descriptive Statistics (Mean, Median, Mode, Std Dev)']),
    code([
      'num_cols = df.select_dtypes(include=[np.number]).columns',
      'stats = df[num_cols].describe().T',
      'stats["median"] = df[num_cols].median()',
      'stats["mode"] = df[num_cols].mode().iloc[0]',
      'display(stats[["mean", "median", "mode", "std", "min", "max"]])',
    ]),
    md(['## 2. Monthly & Quarterly Time-Series Trends']),
    code([
      'df["Date"] = pd.to_datetime(df["Date"])',
      'monthly = df.set_index("Date")["Total Amount"].resample("ME").sum()',
      'quarterly = df.set_index("Date")["Total Amount"].resample("QE").sum()',
      'fig, axes = plt.subplots(1, 2, figsize=(14, 4))',
      'monthly.plot(ax=axes[0], marker="o", title="Monthly Retail Revenue")',
      'quarterly.plot(ax=axes[1], kind="bar", title="Quarterly Retail Revenue")',
      'plt.tight_layout()',
      'plt.show()',
    ]),
    md(['## 3. Demographics, Category Revenue & Correlation Heatmap']),
    code([
      'df["Age_Group"] = pd.cut(df["Age"], bins=[17, 25, 35, 45, 55, 70], labels=["18-25", "26-35", "36-45", "46-55", "56+"])',
      'fig, axes = plt.subplots(1, 3, figsize=(16, 4))',
      'sns.countplot(data=df, x="Age_Group", hue="Gender", ax=axes[0]).set_title("Customer Demographics")',
      'df.groupby("Product Category")["Total Amount"].sum().sort_values().plot(kind="barh", ax=axes[1], title="Revenue by Category")',
      'sns.heatmap(df[num_cols].corr(), annot=True, cmap="Blues", ax=axes[2]).set_title("Feature Correlation")',
      'plt.tight_layout()',
      'plt.show()',
    ]),
  ],
  'l1-p2-customer-seg': [
    code([
      'import pandas as pd',
      'import matplotlib.pyplot as plt',
      'import seaborn as sns',
      'from sklearn.preprocessing import StandardScaler',
      'from sklearn.cluster import KMeans',
      '',
      'df = pd.read_csv("ecommerce_customers.csv").dropna()',
      'features = ["Recency", "Frequency", "Monetary"]',
      'X_scaled = StandardScaler().fit_transform(df[features])',
      'wcss = [KMeans(n_clusters=k, init="k-means++", random_state=42, n_init=10).fit(X_scaled).inertia_ for k in range(2, 9)]',
      'plt.plot(range(2, 9), wcss, marker="o"); plt.title("Elbow Method"); plt.show()',
    ]),
    code([
      'kmeans = KMeans(n_clusters=4, init="k-means++", random_state=42, n_init=10)',
      'df["Cluster"] = kmeans.fit_predict(X_scaled)',
      'profile = df.groupby("Cluster")[features].mean().round(2)',
      'profile["Customers"] = df["Cluster"].value_counts().sort_index()',
      'display(profile)',
    ]),
  ],
  'l1-p3-data-cleaning': [
    code([
      'import pandas as pd',
      'import numpy as np',
      '',
      'raw = pd.read_csv("messy_customer_records.csv")',
      'print("Before — Rows:", len(raw), "| Duplicates:", raw.duplicated().sum())',
      'display(raw.isnull().sum())',
      '',
      'df = raw.drop_duplicates().copy()',
      'gender_map = {"m": "Male", "male": "Male", "f": "Female", "female": "Female"}',
      'df["Gender"] = df["Gender"].astype(str).str.strip().str.lower().map(gender_map).fillna("Female")',
      'df["Annual_Spend"] = pd.to_numeric(df["Annual_Spend"].astype(str).str.replace(r"[$,]", "", regex=True), errors="coerce")',
      'df["Signup_Date"] = pd.to_datetime(df["Signup_Date"], format="mixed", errors="coerce")',
      'df["Age"] = df["Age"].fillna(df["Age"].median())',
      'df["Annual_Spend"] = df["Annual_Spend"].fillna(df["Annual_Spend"].median())',
      'q1, q3 = df["Annual_Spend"].quantile([0.25, 0.75])',
      'df["Annual_Spend"] = df["Annual_Spend"].clip(lower=q1 - 1.5*(q3-q1), upper=q3 + 1.5*(q3-q1))',
      'df.to_csv("cleaned_customer_records.csv", index=False)',
      'print("After — Rows:", len(df), "| Nulls:", int(df.isnull().sum().sum()))',
    ]),
  ],
  'l1-p4-sentiment': [
    code([
      'import re, pandas as pd',
      'from sklearn.model_selection import train_test_split',
      'from sklearn.feature_extraction.text import TfidfVectorizer',
      'from sklearn.naive_bayes import MultinomialNB',
      'from sklearn.linear_model import LogisticRegression',
      'from sklearn.metrics import classification_report',
      '',
      'df = pd.read_csv("reviews_sentiment.csv").dropna(subset=["text", "sentiment"])',
      'df["clean"] = df["text"].str.lower().str.replace(r"[^a-z\\s]", "", regex=True)',
      'X_tr, X_te, y_tr, y_te = train_test_split(df["clean"], df["sentiment"], test_size=0.2, stratify=df["sentiment"], random_state=42)',
      'vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=5000)',
      'X_tr_v, X_te_v = vec.fit_transform(X_tr), vec.transform(X_te)',
      'for name, model in [("Multinomial NB", MultinomialNB()), ("Logistic Regression", LogisticRegression(max_iter=1000))]:',
      '    model.fit(X_tr_v, y_tr)',
      '    print(f"=== {name} ===")',
      '    print(classification_report(y_te, model.predict(X_te_v)))',
    ]),
  ],
  'l2-p1-house-prices': [
    code([
      'import pandas as pd, numpy as np',
      'from sklearn.model_selection import train_test_split',
      'from sklearn.linear_model import LinearRegression, Ridge',
      'from sklearn.metrics import mean_squared_error, r2_score',
      '',
      'df = pd.read_csv("housing.csv").dropna()',
      'X = pd.get_dummies(df.drop(columns=["price"]), drop_first=True)',
      'y = df["price"]',
      'X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)',
      'for name, model in [("OLS Linear", LinearRegression()), ("Ridge (alpha=5)", Ridge(alpha=5.0))]:',
      '    model.fit(X_tr, y_tr)',
      '    preds = model.predict(X_te)',
      '    print(f"{name}: RMSE={np.sqrt(mean_squared_error(y_te, preds)):,.2f} | R2={r2_score(y_te, preds):.4f}")',
    ]),
  ],
  'l2-p2-wine-quality': [
    code([
      'import pandas as pd',
      'from sklearn.model_selection import train_test_split',
      'from sklearn.preprocessing import StandardScaler',
      'from sklearn.pipeline import make_pipeline',
      'from sklearn.ensemble import RandomForestClassifier',
      'from sklearn.linear_model import SGDClassifier',
      'from sklearn.svm import SVC',
      'from sklearn.metrics import classification_report, accuracy_score',
      '',
      'df = pd.read_csv("winequality-red.csv")',
      'df["tier"] = pd.cut(df["quality"], bins=[0, 4, 6, 10], labels=["Low", "Medium", "High"])',
      'X = df.drop(columns=["quality", "tier"]); y = df["tier"]',
      'X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)',
      'models = {"Random Forest": RandomForestClassifier(n_estimators=200, random_state=42), "SGD": make_pipeline(StandardScaler(), SGDClassifier(random_state=42)), "SVC": make_pipeline(StandardScaler(), SVC(random_state=42))}',
      'for name, m in models.items():',
      '    m.fit(X_tr, y_tr); preds = m.predict(X_te)',
      '    print(name, round(accuracy_score(y_te, preds), 4)); print(classification_report(y_te, preds))',
    ]),
  ],
  'l2-p3-fraud-detection': [
    code([
      'import pandas as pd',
      'from sklearn.model_selection import train_test_split',
      'from sklearn.ensemble import RandomForestClassifier',
      'from sklearn.metrics import classification_report, roc_auc_score',
      'from imblearn.over_sampling import SMOTE',
      '',
      'df = pd.read_csv("creditcard.csv")',
      'X, y = df.drop(columns=["Class"]), df["Class"]',
      'X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)',
      'X_res, y_res = SMOTE(random_state=42).fit_resample(X_tr, y_tr)',
      'clf = RandomForestClassifier(n_estimators=120, random_state=42, n_jobs=-1).fit(X_res, y_res)',
      'probs = clf.predict_proba(X_te)[:, 1]',
      'print("ROC-AUC:", round(roc_auc_score(y_te, probs), 4))',
      'print(classification_report(y_te, (probs >= 0.45).astype(int)))',
    ]),
  ],
  'l2-p4-play-store': [
    code([
      'import pandas as pd',
      'apps = pd.read_csv("googleplaystore.csv").drop_duplicates(subset=["App"])',
      'apps = apps[apps["Rating"] <= 5.0].copy()',
      'apps["Installs_Num"] = apps["Installs"].str.replace(r"[+,]", "", regex=True).astype(float)',
      'apps["Price_Num"] = apps["Price"].str.replace("$", "", regex=False).astype(float)',
      'apps["Est_Revenue"] = apps["Installs_Num"] * apps["Price_Num"]',
      'display(apps.groupby("Category").agg(Apps=("App", "count"), Avg_Rating=("Rating", "mean"), Revenue=("Est_Revenue", "sum")).sort_values("Apps", ascending=False).head(10))',
    ]),
  ],
  'l2-p5-autocomplete': [
    code([
      'import re',
      'from collections import Counter, defaultdict',
      '',
      'with open("corpus.txt", encoding="utf-8") as f:',
      '    tokens = re.findall(r"[a-z]+", f.read().lower())',
      'bigrams = defaultdict(Counter)',
      'for w1, w2 in zip(tokens, tokens[1:]):',
      '    bigrams[w1][w2] += 1',
      'print("Top 10 corpus words:", Counter(tokens).most_common(10))',
      'print("Predictions after data:", bigrams["data"].most_common(3))',
    ]),
  ],
};

export function generateProjectNotebookJSON(project: AnalyticsProject): string {
  const header = md([
    `# ${project.title}`,
    `**Level ${project.level} · Project ${project.projectNumber} (${project.domain})**`,
    '',
    `- **Objective**: ${project.objective}`,
    `- **Dataset**: ${project.datasetSummary}`,
    `- **Tech Stack**: ${project.techStack.join(', ')}`,
    '',
    '### Analytical Scope',
    ...project.deliverables.map((d) => `- ${d}`),
  ]);

  const conclusion = md([
    '## Key Findings & Recommendations',
    ...project.conclusions.map((c, idx) => `${idx + 1}. ${c}`),
  ]);

  return JSON.stringify(
    {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
        language_info: { name: 'python', version: '3.11.0' },
      },
      cells: [header, ...(PROJECT_NOTEBOOK_CELLS[project.id] ?? []), conclusion],
    },
    null,
    2
  );
}

export function generateProjectReportMarkdown(project: AnalyticsProject): string {
  return `# ${project.title}

**Category:** ${project.domain} (Level ${project.level} · Project ${project.projectNumber})  
**Tech Stack:** ${project.techStack.join(' · ')}  
**Dataset:** ${project.datasetSummary}

---

## Executive Objective
${project.objective}

## Analytical Methodology & Components
${project.deliverables.map((d, i) => `${i + 1}. ${d}`).join('\n')}

## Key Conclusions & Business Recommendations
${project.conclusions.map((c, i) => `${i + 1}. ${c}`).join('\n')}

## Reproducibility
\`\`\`bash
pip install pandas numpy matplotlib seaborn scikit-learn imbalanced-learn nltk
jupyter notebook ${project.notebookFilename}
\`\`\`
`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
