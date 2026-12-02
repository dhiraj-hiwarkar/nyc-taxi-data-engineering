import os
from pyspark.sql import SparkSession

os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

spark = SparkSession.builder \
    .appName("Verify_Gold_Data") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()

paths = {
    "Daily Revenue": "/data/gold/daily_revenue",
    "Hourly Demand": "/data/gold/hourly_demand",
    "Popular Pickup Zones": "/data/gold/popular_pickup_zones"
}

for name, path in paths.items():
    df = spark.read.parquet(path)
    print(name, ":", df.count(), "records")

spark.stop()