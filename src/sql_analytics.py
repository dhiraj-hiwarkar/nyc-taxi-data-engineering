import os
from pyspark.sql import SparkSession

os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

spark = SparkSession.builder \
    .appName("NYC_Taxi_SQL_Analytics") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()

# Read Gold datasets
daily_df = spark.read.parquet("/data/gold/daily_revenue")
hourly_df = spark.read.parquet("/data/gold/hourly_demand")
zones_df = spark.read.parquet("/data/gold/popular_pickup_zones")

# Register temporary SQL views
daily_df.createOrReplaceTempView("daily_revenue")
hourly_df.createOrReplaceTempView("hourly_demand")
zones_df.createOrReplaceTempView("pickup_zones")

# 1. Highest revenue day
print("\n1. Highest Revenue Day")

spark.sql("""
    SELECT *
    FROM daily_revenue
    ORDER BY total_revenue DESC
    LIMIT 5
""").show(truncate=False)

# 2. Highest demand hour
print("\n2. Highest Demand Hours")

spark.sql("""
    SELECT *
    FROM hourly_demand
    ORDER BY total_trips DESC
    LIMIT 5
""").show()

# 3. Top 10 pickup zones
print("\n3. Top 10 Pickup Zones")

spark.sql("""
    SELECT
        pickup_borough,
        pickup_zone,
        total_trips,
        ROUND(total_revenue, 2) AS total_revenue
    FROM pickup_zones
    ORDER BY total_trips DESC
    LIMIT 10
""").show(truncate=False)

# 4. Average revenue per trip
print("\n4. Average Revenue Per Trip")

spark.sql("""
    SELECT
        ROUND(SUM(total_revenue) / SUM(total_trips), 2)
        AS average_revenue_per_trip
    FROM daily_revenue
""").show()

# 5. Borough-wise revenue
print("\n5. Borough-wise Revenue")

spark.sql("""
    SELECT
        pickup_borough,
        SUM(total_trips) AS total_trips,
        ROUND(SUM(total_revenue), 2) AS total_revenue
    FROM pickup_zones
    GROUP BY pickup_borough
    ORDER BY total_revenue DESC
""").show(truncate=False)

spark.stop()