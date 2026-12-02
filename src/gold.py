import os
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, count, sum, hour, to_date, desc
)

os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

spark = SparkSession.builder \
    .appName("NYC_Taxi_Gold_Pipeline") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()

silver_path = "/data/silver/yellow_taxi"

daily_path = "/data/gold/daily_revenue"
hourly_path = "/data/gold/hourly_demand"
zones_path = "/data/gold/popular_pickup_zones"

# Read Silver data
silver_df = spark.read.parquet(silver_path)

print("Silver records:", silver_df.count())

# Keep January 2025 pickup records
january_df = silver_df.filter(
    (col("tpep_pickup_datetime") >= "2025-01-01") &
    (col("tpep_pickup_datetime") < "2025-02-01")
)

# 1. Daily Revenue
daily_revenue_df = january_df.groupBy(
    to_date("tpep_pickup_datetime").alias("trip_date")
).agg(
    count("*").alias("total_trips"),
    sum("fare_amount").alias("total_fare"),
    sum("tip_amount").alias("total_tips"),
    sum("tolls_amount").alias("total_tolls"),
    sum("total_amount").alias("total_revenue")
).orderBy("trip_date")

daily_revenue_df.write.mode("overwrite").parquet(daily_path)

print("Daily revenue dataset created!")
print("Daily revenue records:", daily_revenue_df.count())

# 2. Hourly Demand
hourly_demand_df = january_df.groupBy(
    hour("tpep_pickup_datetime").alias("pickup_hour")
).agg(
    count("*").alias("total_trips")
).orderBy("pickup_hour")

hourly_demand_df.write.mode("overwrite").parquet(hourly_path)

print("Hourly demand dataset created!")
print("Hourly demand records:", hourly_demand_df.count())

# 3. Popular Pickup Zones
popular_pickup_zones_df = january_df.groupBy(
    "PULocationID",
    "pickup_borough",
    "pickup_zone"
).agg(
    count("*").alias("total_trips"),
    sum("total_amount").alias("total_revenue")
).orderBy(desc("total_trips"))

popular_pickup_zones_df.write.mode("overwrite").parquet(zones_path)

print("Popular pickup zones dataset created!")
print("Popular pickup zones records:", popular_pickup_zones_df.count())

# Display results
print("\nTop 10 pickup zones:")
popular_pickup_zones_df.show(10, truncate=False)

print("\nHourly demand:")
hourly_demand_df.show(24)

print("\nDaily revenue:")
daily_revenue_df.show(31)

spark.stop()