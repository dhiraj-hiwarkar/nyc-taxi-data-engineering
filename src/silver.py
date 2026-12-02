
import os

from pyspark.sql import SparkSession
from pyspark.sql.functions import col, when, broadcast

# Configure Python for Spark workers
os.environ["PYSPARK_PYTHON"] = "/usr/bin/python3"
os.environ["PYSPARK_DRIVER_PYTHON"] = "/usr/local/bin/python3"

# Create Spark session
spark = SparkSession.builder \
    .appName("NYC_Taxi_Silver_Pipeline") \
    .master("spark://bd-spark-master:7077") \
    .config("spark.pyspark.python", "/usr/bin/python3") \
    .config("spark.pyspark.driver.python", "/usr/local/bin/python3") \
    .config("spark.executorEnv.PYSPARK_PYTHON", "/usr/bin/python3") \
    .getOrCreate()



# Define input and output paths
bronze_path = "/data/bronze/yellow_taxi"
silver_path = "/data/silver/yellow_taxi"
quarantine_path = "/data/quarantine/yellow_taxi"
zone_path = "/data/raw/taxi_zone_lookup.csv"

# Read Bronze data
bronze_df = spark.read.parquet(bronze_path)

print("Bronze records:", bronze_df.count())

# Read taxi zone lookup
zone_df = spark.read \
    .option("header", True) \
    .option("inferSchema", True) \
    .csv(zone_path)



# Identify invalid timestamps
invalid_timestamp_condition = (
    col("tpep_dropoff_datetime") <
    col("tpep_pickup_datetime")
)

# Separate invalid and valid records
quarantine_df = bronze_df.filter(invalid_timestamp_condition)

silver_df = bronze_df.filter(~invalid_timestamp_condition)

# Save invalid records
quarantine_df.write \
    .mode("overwrite") \
    .parquet(quarantine_path)

print("Quarantine records:", quarantine_df.count())
print("Valid records:", silver_df.count())


# data-quality flags
silver_df = silver_df.withColumn(
    "has_negative_fare",
    when(col("fare_amount") < 0, True).otherwise(False)
).withColumn(
    "has_zero_distance",
    when(col("trip_distance") == 0, True).otherwise(False)
)

print("Data quality flags added.")


# separate pickup and drop-off lookup tables.
pickup_zones = zone_df.select(
    col("LocationID").alias("PULocationID"),
    col("Borough").alias("pickup_borough"),
    col("Zone").alias("pickup_zone")
)

dropoff_zones = zone_df.select(
    col("LocationID").alias("DOLocationID"),
    col("Borough").alias("dropoff_borough"),
    col("Zone").alias("dropoff_zone")
)


# Join the zone information- using broadcast join beacause the taxi zone lookup table is small compared with the trip dataset.
silver_df = silver_df.join(
    broadcast(pickup_zones),
    on="PULocationID",
    how="left"
).join(
    broadcast(dropoff_zones),
    on="DOLocationID",
    how="left"
)

print("Pickup and drop-off zone information added.")


# Save silver data

silver_df.write \
    .mode("overwrite") \
    .parquet(silver_path)

print("Silver layer successfully created!")

# Verify saved data
silver_check = spark.read.parquet(silver_path)

print("Silver records:", silver_check.count())
print("Silver columns:", len(silver_check.columns))

silver_check.show(5, truncate=False)

spark.stop()
