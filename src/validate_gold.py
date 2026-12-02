import os
from pyspark.sql import SparkSession
from pyspark.sql.functions import sum, round

os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

spark = SparkSession.builder \
    .appName("Gold_Data_Validation") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()

daily = spark.read.parquet("/data/gold/daily_revenue")
zones = spark.read.parquet("/data/gold/popular_pickup_zones")

print("DAILY REVENUE TOTALS")
daily.select(
    sum("total_trips").alias("trips"),
    round(sum("total_revenue"), 2).alias("revenue")
).show()

print("PICKUP ZONE TOTALS")
zones.select(
    sum("total_trips").alias("trips"),
    round(sum("total_revenue"), 2).alias("revenue")
).show()

spark.stop()