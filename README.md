# NYC Yellow Taxi Data Engineering Pipeline

## Project Overview

An end-to-end data engineering project using PySpark, SQL, Docker, and AWS S3. The project processes official NYC Yellow Taxi trip data for January 2025 using Medallion Architecture.

## Technologies Used

- Python
- Apache Spark and PySpark
- SQL
- AWS S3
- Hadoop S3A Connector
- Docker
- JupyterLab
- Parquet
- Git and GitHub

## Dataset

Source: NYC Taxi and Limousine Commission (TLC)

- Yellow Taxi Trip Records – January 2025
- Taxi Zone Lookup Dataset

Official source: https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page

## Architecture

Raw Data → Bronze → Silver → Gold

Invalid timestamp records are stored separately in the Quarantine layer.

## Pipeline Workflow

### Bronze Layer
- Reads the original Yellow Taxi Parquet dataset.
- Preserves source records.
- Stores data in Parquet format.

### Silver Layer
- Validates pickup and drop-off timestamps.
- Separates invalid timestamp records into quarantine.
- Flags negative fares and zero-distance trips.
- Enriches records with pickup and drop-off zone details.
- Uses broadcast joins for zone enrichment.

### Gold Layer

Creates three analytics datasets:

- Daily Revenue
- Hourly Demand
- Popular Pickup Zones

### SQL Analytics

Uses Spark SQL to analyze:

- Highest revenue day
- Highest demand hours
- Top 10 pickup zones
- Average revenue per trip
- Borough-wise revenue

### AWS S3 Integration

- Uploads Raw, Bronze, Silver, Quarantine, and Gold datasets to Amazon S3.
- Reads Parquet datasets directly from S3 using PySpark and the Hadoop S3A connector.
- Verifies record counts and revenue reconciliation.

## Project Results

| Metric | Result |
|---|---:|
| Raw records | 3,475,226 |
| Valid Silver records | 3,475,102 |
| Quarantined records | 124 |
| Daily Revenue rows | 31 |
| Hourly Demand rows | 24 |
| Popular Pickup Zones | 261 |
| Average total amount per trip | $25.61 |
| Total revenue | $89,001,305.87 |

## Data Quality Checks

- Exact duplicate records: 0
- Invalid pickup/drop-off zone IDs: 0
- Negative fare records: Flagged
- Zero-distance records: Flagged
- Invalid timestamp records: 124 quarantined

## Revenue Reconciliation

Daily Revenue and Popular Pickup Zones totals matched:

- Revenue: $89,001,305.87
- Trips: 3,475,080

## Project Structure

taxi-data-engineering/
- notebooks/
  - taxi_pipeline.ipynb
- src/
  - bronze.py
  - silver.py
  - gold.py
  - sql_analytics.py
  - verify_gold.py
  - validate_gold.py
- README.md
- requirements.txt
- .gitignore

## How to Run

1. Clone the repository.
2. Install dependencies using `pip install -r requirements.txt`.
3. Set up a Spark environment.
4. Download the NYC TLC January 2025 dataset and Taxi Zone Lookup CSV.
5. Configure input and output paths in the scripts.
6. Configure AWS credentials securely if using S3.

Run scripts in this order:

1. `python src/bronze.py`
2. `python src/silver.py`
3. `python src/gold.py`
4. `python src/verify_gold.py`
5. `python src/sql_analytics.py`
6. `python src/validate_gold.py`

## Future Improvements

- Automate pipeline execution using Apache Airflow.
- Implement incremental data processing.
- Add AWS Glue Data Catalog.
- Build dashboards using Power BI or Amazon QuickSight.

## Security

Never upload AWS access keys, secret keys, or credentials to GitHub.
