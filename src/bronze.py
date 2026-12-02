
import os
from pyspark.sql import SparkSession

# Configure Python for Spark workers
os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

# Create Spark session
spark = SparkSession.builder \
    .appName("NYC_Taxi_Bronze_Pipeline") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()

# Define input and output paths
input_path = "/data/raw/yellow_tripdata_2025-01.parquet"
bronze_path = "/data/bronze/yellow_taxi"

# Read raw Parquet data
taxi_df = spark.read.parquet(input_path)

print("Raw records:", taxi_df.count())

# Write data into Bronze layer
taxi_df.write \
    .mode("overwrite") \
    .parquet(bronze_path)

print("Bronze layer successfully created!")

# Verify Bronze data
bronze_df = spark.read.parquet(bronze_path)

print("Bronze records:", bronze_df.count())

spark.stop()
