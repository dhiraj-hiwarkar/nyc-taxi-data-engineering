
# NYC Yellow Taxi Data Engineering Pipeline

An end-to-end data engineering project that processes official NYC Yellow Taxi trip data using **PySpark, Apache Spark, Spark SQL, Docker, and AWS S3**.

The pipeline implements the **Medallion Architecture (Bronze → Silver → Gold)** to ingest, validate, transform, enrich, and analyze approximately 3.47 million taxi trip records from January 2025.

## Project Objective

Build a reliable data pipeline that can:

- Ingest large-scale taxi trip data.
- Perform data quality validation and transformation.
- Identify and quarantine invalid records.
- Enrich trip data with taxi-zone information.
- Generate business-ready analytical datasets.
- Store processed datasets in Amazon S3.
- Perform business analysis using Spark SQL.
- Validate data consistency through reconciliation checks.

## Architecture

```text
             NYC TLC Yellow Taxi Dataset
                         |
                         v
                  +-------------+
                  |  Raw Layer  |
                  | Parquet/CSV |
                  +------+------+
                         |
                         v
                  +-------------+
                  | Bronze Layer|
                  | Raw Ingestion|
                  +------+------+
                         |
                         v
                  +------------------+
                  |   Silver Layer   |
                  |------------------|
                  | Data Validation  |
                  | Quality Flags    |
                  | Zone Enrichment  |
                  +--------+---------+
                           |
                  +--------+---------+
                  |                  |
                  v                  v
            +-----------+      +-------------+
            | Quarantine|      | Gold Layer  |
            | Invalid   |      |-------------|
            | Timestamps|      | Daily Revenue|
            +-----------+      | Hourly Demand|
                               | Pickup Zones |
                               +------+------+
                                      |
                         +------------+------------+
                         |                         |
                         v                         v
                    Spark SQL                  AWS S3
                    Analytics               Cloud Storage
```

## Technologies Used

| Technology | Purpose |
|---|---|
| Python | Pipeline development |
| PySpark | Distributed data processing |
| Apache Spark | Processing engine |
| Spark SQL | Analytical queries |
| AWS S3 | Cloud data storage |
| Hadoop S3A | Spark-to-S3 integration |
| Docker | Spark cluster environment |
| JupyterLab | Development and testing |
| Parquet | Columnar data storage |
| Git & GitHub | Version control |

## Dataset

**Source:** NYC Taxi and Limousine Commission (TLC)

- Yellow Taxi Trip Records – January 2025
- Taxi Zone Lookup Dataset
- Approximately 3.47 million trip records

Official dataset source:

https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page

## Pipeline Workflow

### 1. Bronze Layer – Data Ingestion

- Reads the original NYC TLC Parquet dataset.
- Preserves source records and schema.
- Stores ingested data in Parquet format.

**Input:** `yellow_tripdata_2025-01.parquet`

**Output:** `/data/bronze/yellow_taxi`

### 2. Silver Layer – Data Cleaning and Enrichment

Performs data quality validation and transformation.

**Data Quality Processing**
- Validates pickup and drop-off timestamps.
- Separates invalid timestamp records into a quarantine layer.
- Flags negative fare records.
- Flags zero-distance trips.
- Checks duplicate records.
- Validates pickup and drop-off zone IDs.

**Data Enrichment**

Uses Spark broadcast joins to add:
- Pickup Borough
- Pickup Zone
- Drop-off Borough
- Drop-off Zone

**Output:** `/data/silver/yellow_taxi`

**Quarantine:** `/data/quarantine/yellow_taxi`

### 3. Gold Layer – Business Aggregation

Creates three analytics-ready datasets.

**Daily Revenue**
- Daily trip count
- Fare amount
- Tips
- Tolls
- Total revenue

**Hourly Demand**
- Trip volume grouped by pickup hour.

**Popular Pickup Zones**
- Trip volume
- Total revenue
- Pickup borough
- Pickup zone

**Output locations:**
- `/data/gold/daily_revenue`
- `/data/gold/hourly_demand`
- `/data/gold/popular_pickup_zones`

## Data Quality Results

| Quality Check | Result |
|---|---:|
| Raw records | 3,475,226 |
| Valid Silver records | 3,475,102 |
| Quarantined timestamp records | 124 |
| Exact duplicate records | 0 |
| Invalid pickup/drop-off zone IDs | 0 |
| Negative fare records flagged | 144,118 |
| Zero-distance trips flagged | 90,893 |

Invalid and suspicious records were not blindly deleted. Invalid timestamps were quarantined, while negative fares and zero-distance trips were retained with quality flags for further analysis.

## Business Analytics Results

The pipeline generated the following results for January 2025.

| Metric | Result |
|---|---:|
| Total revenue | $89,001,305.87 |
| Average trip amount | $25.61 |
| Gold trip count | 3,475,080 |
| Daily revenue records | 31 |
| Hourly demand records | 24 |
| Pickup zones analyzed | 261 |

### Key Business Insights

- **Peak demand:** 6 PM recorded the highest hourly demand with 267,949 trips.
- **Revenue performance:** January 16, 2025, was the highest-revenue day, generating $3,595,649.52 across 138,708 trips.
- **Pickup activity:** Manhattan accounted for the majority of pickup activity and revenue.
- **Airport revenue:** JFK Airport was among the highest-revenue pickup zones despite not having the highest trip volume.
- **Popular locations:** Midtown and Upper East Side locations generated some of the highest trip volumes.

## Spark SQL Analytics

Spark SQL was used to answer business questions such as:

- Which day generated the highest revenue?
- What hours have the highest taxi demand?
- Which pickup zones have the highest trip volume?
- What is the average revenue per trip?
- How is revenue distributed across pickup boroughs?

**Key findings:**

| Analysis | Result |
|---|---|
| Highest revenue day | January 16, 2025 |
| Revenue on highest revenue day | $3,595,649.52 |
| Trips on highest revenue day | 138,708 |
| Peak demand hour | 6 PM |
| Trips during peak hour | 267,949 |
| Average trip amount | $25.61 |

## AWS S3 Integration

The complete pipeline was integrated with Amazon S3 for cloud storage.

**S3 data organization**

```text
S3 Bucket
|
+-- raw/
+-- bronze/
+-- silver/
+-- quarantine/
+-- gold/
    +-- daily_revenue/
    +-- hourly_demand/
    +-- popular_pickup_zones/
```

**Integration activities:**
- Uploaded Raw, Bronze, Silver, Quarantine, and Gold datasets to Amazon S3.
- Configured the Hadoop S3A connector.
- Read Parquet datasets directly from S3 using PySpark.
- Verified record counts between local processing and S3.
- Performed revenue and trip-count reconciliation using S3 datasets.

## Revenue Reconciliation

Two independently aggregated Gold datasets were compared to verify consistency.

| Validation | Daily Revenue | Pickup Zone Revenue |
|---|---:|---:|
| Total revenue | $89,001,305.87 | $89,001,305.87 |
| Total trips | 3,475,080 | 3,475,080 |

**Result:** Both revenue and trip counts matched successfully.

This validation confirms that the daily revenue and pickup-zone aggregations are consistent.

## Project Structure

```text
nyc-taxi-data-engineering/
|
+-- notebooks/
|   +-- taxi_pipeline.ipynb
|
+-- src/
|   +-- bronze.py
|   +-- silver.py
|   +-- gold.py
|   +-- sql_analytics.py
|   +-- verify_gold.py
|   +-- validate_gold.py
|
+-- README.md
+-- requirements.txt
+-- .gitignore
```

Large datasets, generated Parquet files, execution logs, temporary files, and credentials are excluded using `.gitignore`.

## How to Run

### Prerequisites

- Python
- Apache Spark and PySpark
- Docker Desktop
- JupyterLab
- AWS account and S3 access for cloud integration

### 1. Clone the Repository

```bash
git clone https://github.com/dhiraj-hiwarkar/nyc-taxi-data-engineering.git
cd nyc-taxi-data-engineering
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Download the Dataset

Download the January 2025 Yellow Taxi Parquet file and Taxi Zone Lookup CSV from the official NYC TLC website.

### 4. Configure the Environment

Set up the Spark environment and configure the input/output paths according to your environment.

For AWS S3 integration, configure AWS credentials securely. Never hardcode credentials in source code.

### 5. Run the Pipeline

Execute the scripts in the following order:

```bash
python src/bronze.py
python src/silver.py
python src/gold.py
python src/verify_gold.py
python src/sql_analytics.py
python src/validate_gold.py
```

**Note:** The scripts may require path and Spark configuration adjustments depending on your local or Docker environment.

## Future Improvements

- Automate pipeline execution using Apache Airflow.
- Implement incremental data processing.
- Integrate AWS Glue Data Catalog.
- Build interactive dashboards using Power BI or Amazon QuickSight.
- Add automated testing and pipeline monitoring.

## Security

- AWS credentials are excluded from GitHub.
- Environment files and sensitive configuration are excluded using `.gitignore`.
- Never upload AWS access keys, secret keys, or credentials to a public repository.

## Project Highlights

- Built an end-to-end PySpark ETL pipeline using Medallion Architecture.
- Processed approximately 3.47 million NYC taxi trip records.
- Implemented data validation, quarantine handling, and broadcast joins.
- Created analytics-ready Gold datasets using PySpark.
- Performed business analysis using Spark SQL.
- Integrated Amazon S3 using the Hadoop S3A connector.
- Validated cloud data through record-count checks and revenue reconciliation.
