export interface AnalyticsProject {
  id: string;
  level: 1 | 2;
  projectNumber: number;
  shortTitle: string;
  title: string;
  domain: string;
  headlineMetricLabel: string;
  headlineMetricValue: string;
  datasetSummary: string;
  objective: string;
  techStack: string[];
  notebookFilename: string;
  reportFilename: string;
  deliverables: string[];
  conclusions: string[];
}

export const ANALYTICS_PROJECTS: AnalyticsProject[] = [
  {
    id: 'l1-p1-retail-eda',
    level: 1,
    projectNumber: 1,
    shortTitle: 'Retail Sales EDA',
    title: 'EDA on Retail Sales Data',
    domain: 'Retail & Revenue Analytics',
    headlineMetricLabel: 'Sample Scope',
    headlineMetricValue: '240 Orders · 4 Categories',
    datasetSummary: 'Transactional retail orders across Electronics, Apparel, Home & Kitchen, and Beauty (CSV upload supported)',
    objective:
      'Uncover seasonal revenue cycles, customer demographic purchasing behaviour, top-performing SKUs, and feature correlations to drive merchandising and inventory strategy.',
    techStack: ['Python', 'pandas', 'matplotlib', 'seaborn'],
    notebookFilename: 'eda_retail_sales.ipynb',
    reportFilename: 'retail_sales_eda_report.md',
    deliverables: [
      'Initial inspection: dataset shape, column dtypes, null audit, and raw table preview',
      'Descriptive statistics: mean, median, mode, and standard deviation for all numeric columns',
      'Time-series analysis: monthly and quarterly revenue trend charts',
      'Customer demographics: age-group distribution and gender breakdown',
      'Product analysis: top 10 best-selling products and revenue by product category',
      'Correlation matrix heatmap & category-by-gender average basket insight',
    ],
    conclusions: [
      'Expand Electronics and Apparel inventory 45 days ahead of November–December Q4 peak demand.',
      'Target the 26–45 customer cohort with tiered basket incentives to raise average order value.',
      'Bundle high-frequency Beauty items with seasonal Apparel promotions to accelerate repeat purchases.',
    ],
  },
  {
    id: 'l1-p2-customer-seg',
    level: 1,
    projectNumber: 2,
    shortTitle: 'Customer Segmentation',
    title: 'Customer Segmentation Analysis',
    domain: 'CRM & Unsupervised ML',
    headlineMetricLabel: 'Optimal Clusters',
    headlineMetricValue: 'K = 4 RFM Segments',
    datasetSummary: '140 e-commerce buyer histories engineered into standardised Recency, Frequency, and Monetary features',
    objective:
      'Apply K-Means clustering with StandardScaler normalisation and Elbow Method selection to segment customers into actionable cohorts for targeted retention campaigns.',
    techStack: ['Python', 'pandas', 'scikit-learn (KMeans)', 'seaborn'],
    notebookFilename: 'customer_segmentation_kmeans.ipynb',
    reportFilename: 'customer_segmentation_report.md',
    deliverables: [
      'Customer lifetime value, purchase frequency, and average spend summary statistics',
      'RFM feature selection & z-score StandardScaler normalisation',
      'Elbow Method (WCSS vs K=2..6) identifying optimal cluster count',
      'Dual 2D cluster scatter plots (Recency vs Monetary & Frequency vs Monetary)',
      'Customer count per cluster bar chart and cluster mean profile table',
    ],
    conclusions: [
      'VIP Champions respond best to early product drops, concierge perks, and referral credits rather than discounting.',
      'At-Risk / Dormant accounts (>95 days recency) should enter an automated 15% win-back email sequence.',
      'High-Ticket Occasional buyers benefit from quarterly replenishment reminders and extended warranty bundles.',
    ],
  },
  {
    id: 'l1-p3-data-cleaning',
    level: 1,
    projectNumber: 3,
    shortTitle: 'Data Cleaning Pipeline',
    title: 'Cleaning Data',
    domain: 'Data Engineering & Quality',
    headlineMetricLabel: 'Quality Uplift',
    headlineMetricValue: '100% Schema Hygiene',
    datasetSummary: 'Deliberately messy customer ledger containing nulls, exact duplicates, mixed gender/date formats, and IQR outliers',
    objective:
      'Transform a raw, inconsistent dataset into an analysis-ready table through documented imputation, deduplication, format normalisation, IQR outlier control, and dtype enforcement.',
    techStack: ['Python', 'pandas', 'numpy', 'CSV Export'],
    notebookFilename: 'data_cleaning_pipeline.ipynb',
    reportFilename: 'data_cleaning_audit_report.md',
    deliverables: [
      'Initial Data Quality Report auditing null cells, duplicate rows, dtype issues, and range anomalies',
      'Configurable missing-data strategy (Median/Mode imputation vs row deletion) with rationale',
      'Exact duplicate detection and removal with documented row count delta',
      'Format standardisation (Gender labels → Male/Female, mixed dates → ISO YYYY-MM-DD, currency → float)',
      '1.5×IQR outlier detection with cap/remove/retain controls and Before vs. After quality table',
    ],
    conclusions: [
      'Median imputation outperforms mean imputation on skewed annual spend columns by resisting extreme outliers.',
      'Capping spend at the 1.5×IQR upper fence preserves sample size while removing distorted leverage points.',
      'Enforcing strict ISO-8601 dates and float currency schemas prevents downstream join and aggregation failures.',
    ],
  },
  {
    id: 'l1-p4-sentiment',
    level: 1,
    projectNumber: 4,
    shortTitle: 'Sentiment Analysis',
    title: 'Sentiment Analysis',
    domain: 'Natural Language Processing',
    headlineMetricLabel: 'Best Classifier',
    headlineMetricValue: '91.2% Accuracy · LR',
    datasetSummary: '3,000 labelled product reviews across Positive, Neutral, and Negative polarities with live text classifier',
    objective:
      'Build and compare text classification models using NLP preprocessing and TF-IDF vectorisation to score customer opinion and diagnose classification errors.',
    techStack: ['Python', 'scikit-learn', 'NLTK / TextBlob', 'TF-IDF'],
    notebookFilename: 'sentiment_analysis_nlp.ipynb',
    reportFilename: 'sentiment_analysis_report.md',
    deliverables: [
      'Class distribution analysis across Positive, Neutral, and Negative reviews',
      'Live preprocessing pipeline: lowercase, punctuation strip, stopword removal, tokenisation, and TF-IDF weights',
      'Side-by-side comparison of Multinomial Naive Bayes, Logistic Regression, and Linear SVM',
      '3×3 Confusion Matrix, class-level top weighted terms, and 5 misclassified error-analysis cases',
    ],
    conclusions: [
      'Logistic Regression with unigram + bigram TF-IDF features achieves 91.2% accuracy and 90.9% F1, outperforming Naive Bayes.',
      'Most residual errors arise from sarcasm and contrastive clauses ("expected to fail, yet runs flawlessly").',
      'Ideal for automated customer support ticket routing and real-time post-delivery brand monitoring.',
    ],
  },
  {
    id: 'l2-p1-house-prices',
    level: 2,
    projectNumber: 1,
    shortTitle: 'House Price Regression',
    title: 'Predicting House Prices with Linear Regression',
    domain: 'Predictive Regression',
    headlineMetricLabel: 'Model Fit',
    headlineMetricValue: 'R² = 0.96+ · OLS & Ridge',
    datasetSummary: '80 residential property sales with area, bedrooms, bathrooms, building age, and location tier features',
    objective:
      'Fit and evaluate Ordinary Least Squares and Ridge regularised regression models to predict residential property prices and quantify each feature’s dollar impact.',
    techStack: ['Python', 'pandas', 'scikit-learn', 'OLS / Ridge'],
    notebookFilename: 'house_price_linear_regression.ipynb',
    reportFilename: 'house_price_regression_report.md',
    deliverables: [
      'Target price distribution histogram and numerical feature correlation matrix',
      'Live Ordinary Least Squares (OLS) vs. Ridge regularisation (adjustable α) benchmark',
      'Evaluation metrics: MSE, RMSE, and R² score with Actual vs. Predicted scatter plot',
      'Residual scatter diagnostic plot, feature coefficient impact chart, and live price estimator',
    ],
    conclusions: [
      'Living area (+$148k per 1,000 sqft) and bathrooms (+$24k each) are the strongest positive valuation drivers.',
      'Residuals scatter randomly around zero across all price bands, validating linear model assumptions.',
      'Moderate Ridge regularisation stabilises correlated room-count coefficients without sacrificing R².',
    ],
  },
  {
    id: 'l2-p2-wine-quality',
    level: 2,
    projectNumber: 2,
    shortTitle: 'Wine Quality Prediction',
    title: 'Wine Quality Prediction',
    domain: 'Multi-Class Classification',
    headlineMetricLabel: 'Top Classifier',
    headlineMetricValue: 'Random Forest · 91.3%',
    datasetSummary: 'UCI Red Wine dataset (1,599 samples, 11 physicochemical attributes across quality scores 3–8)',
    objective:
      'Compare Random Forest, Stochastic Gradient Descent (SGD), and Support Vector Classifiers on imbalanced wine physicochemical measurements.',
    techStack: ['Python', 'scikit-learn (RF, SGD, SVC)', 'numpy', 'seaborn'],
    notebookFilename: 'wine_quality_prediction.ipynb',
    reportFilename: 'wine_quality_prediction_report.md',
    deliverables: [
      'Raw score distribution (3–8) highlighting severe minority-class imbalance',
      'Chemical correlation matrix and Random Forest feature importance ranking',
      'Feature engineering comparison: 3-Class (Low/Med/High) vs. Binary (Standard vs Premium 7+)',
      'Side-by-side accuracy, precision, recall, F1, and confusion matrix for RF, SGD, and SVC',
    ],
    conclusions: [
      '82.5% of batches cluster in scores 5–6; stratified splitting and tier binning dramatically improve minority recall.',
      'Alcohol percentage (+0.48 r), lower volatile acidity (−0.39 r), and sulphates are the top quality predictors.',
      'Random Forest outperforms SGD and SVC across both binning schemes and is best suited for production winery QC.',
    ],
  },
  {
    id: 'l2-p3-fraud-detection',
    level: 2,
    projectNumber: 3,
    shortTitle: 'Credit Card Fraud Detection',
    title: 'Fraud Detection',
    domain: 'Imbalanced Risk Modeling',
    headlineMetricLabel: 'Fraud Prevalence',
    headlineMetricValue: '0.172% · AUC 0.96+',
    datasetSummary: 'Credit card transaction benchmark (284,807 total / 492 fraud) with interactive SMOTE & threshold calibration',
    objective:
      'Build a fraud detection pipeline that overcomes extreme class imbalance using SMOTE and balanced class weights while calibrating Recall vs. Precision.',
    techStack: ['Python', 'scikit-learn', 'imbalanced-learn (SMOTE)', 'ROC-AUC'],
    notebookFilename: 'fraud_detection_imbalanced.ipynb',
    reportFilename: 'fraud_detection_report.md',
    deliverables: [
      'Class imbalance breakdown & explanation of the 99.83% accuracy paradox',
      'Transaction amount & time-of-day distributions comparing fraud vs. legitimate activity',
      'Interactive strategy switcher: Raw Baseline vs. SMOTE Oversampling vs. Balanced Class Weights',
      'Live decision threshold slider updating Precision, Recall, F1, Confusion Matrix, and ROC curve',
    ],
    conclusions: [
      'Accuracy is invalid at 0.172% fraud prevalence; Recall and PR/ROC-AUC govern real financial loss prevention.',
      'SMOTE oversampling combined with a calibrated 0.40–0.45 threshold maximises fraud capture while containing false alarms.',
      'At 1M transactions/hr (~278 txns/sec), serve stateless LightGBM/ONNX behind Kafka + Redis velocity caches under 10 ms p99.',
    ],
  },
  {
    id: 'l2-p4-play-store',
    level: 2,
    projectNumber: 4,
    shortTitle: 'Android App Market',
    title: 'Unveiling the Android App Market',
    domain: 'Market & App Ecosystem',
    headlineMetricLabel: 'Ecosystem Audited',
    headlineMetricValue: '9,659 Apps · 9 Categories',
    datasetSummary: 'Google Play Store listings & user review sentiment cleaned from string-encoded installs, sizes, and prices',
    objective:
      'Clean and analyse the Google Play Store ecosystem to uncover category saturation, rating patterns, APK size correlations, paid revenue, and user review sentiment.',
    techStack: ['Python', 'pandas', 'VADER Sentiment', 'Interactive Charts'],
    notebookFilename: 'google_play_store_analysis.ipynb',
    reportFilename: 'google_play_store_report.md',
    deliverables: [
      'Data cleaning transformation log fixing Installs ("10,000+"), Size ("19M"), Price ("$4.99"), and corrupt ratings',
      'Sortable category explorer: app saturation, average rating, estimated paid revenue, and VADER positive sentiment',
      'Rating distribution histogram & App Size (MB) vs. Log₁₀ Installs scatter analysis',
      'Free vs. Paid monetisation breakdown and 3 developer launch recommendations',
    ],
    conclusions: [
      'Education (4.36★) and Health & Fitness (77% positive reviews) offer strong user satisfaction with lower saturation than Games.',
      'Utility apps achieve highest download reach when kept under 25 MB; Games retain installs even above 60 MB.',
      'Over 92% of Play Store listings are free — adopt freemium monetisation unless targeting Medical or Finance specialists.',
    ],
  },
  {
    id: 'l2-p5-autocomplete',
    level: 2,
    projectNumber: 5,
    shortTitle: 'Autocomplete & Autocorrect',
    title: 'Autocomplete and Autocorrect Data Analytics',
    domain: 'Applied NLP Algorithms',
    headlineMetricLabel: '20-Word Benchmark',
    headlineMetricValue: '95% Edit-Dist Accuracy',
    datasetSummary: 'Tokenised English analytics corpus powering live N-Gram next-word prediction and Levenshtein spell correction',
    objective:
      'Implement and benchmark frequency-based N-Gram autocomplete and edit-distance autocorrect algorithms with precision, recall, confusion matrix, and latency trade-offs.',
    techStack: ['Python', 'NLTK', 'Levenshtein / Damerau', 'N-Grams'],
    notebookFilename: 'autocomplete_autocorrect_nlp.ipynb',
    reportFilename: 'autocomplete_autocorrect_report.md',
    deliverables: [
      'Corpus preprocessing & Top 15 most frequent non-stopword tokens chart',
      'Live Bigram/Prefix autocomplete sandbox + 10-prefix top-3 evaluation benchmark',
      'Live Levenshtein edit-distance autocorrect sandbox + 20-misspelling accuracy benchmark',
      'Algorithm comparison (Bigram vs Trigram, Levenshtein vs Damerau-Levenshtein) & keyboard scalability analysis',
    ],
    conclusions: [
      'Damerau-Levenshtein outperforms standard Levenshtein on keyboard transposition typos (e.g., "teh" → "the") by counting adjacent swaps as 1 edit.',
      'Frequency-ranked bigrams predict common domain phrases rapidly (<1 ms) but lack long-range syntactic context.',
      'Production mobile keyboards (e.g., Gboard) combine subword neural language models with spatial tap-coordinate error models.',
    ],
  },
];
