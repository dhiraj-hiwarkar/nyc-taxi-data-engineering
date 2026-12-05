/* Descriptions shown in the stage inspector. Logic mirrors src/*.py. */
(function () {
  const m = TAXI.metrics, r = m.records, q = m.quality, g = m.gold;
  const n = v => v.toLocaleString("en-US");
  const usd = v => "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const S = (name, purpose, input, logic, output, counts, tech, checks) => ({ name, purpose, input, logic, output, counts, tech, checks });
  TAXI.stages = {
    tlc: S("NYC TLC trip data", "Official source of Yellow Taxi trips for " + m.period + ".", "NYC Taxi and Limousine Commission trip records",
      ["One monthly Parquet file is downloaded for batch processing."], "yellow_tripdata_2025-01.parquet",
      [["Trip records", n(r.raw)], ["Columns", m.columns.bronze]], ["Parquet"], ["Row count and schema inspected in the notebook"]),
    lookup: S("Taxi zone lookup", "Maps location IDs to borough and zone names.", "NYC TLC taxi zone lookup",
      ["Read with a header row and inferred schema.", "Used twice in Silver: once for pickup, once for drop-off."], "taxi_zone_lookup.csv",
      [["Invalid pickup or drop-off IDs in trips", q.invalidZoneIds]], ["CSV", "PySpark"], ["Left anti joins confirmed every trip location ID exists in the lookup"]),
    raw: S("Raw data", "Keeps the source files unchanged as the starting point of lineage.", "TLC Parquet file and zone CSV",
      ["Files are stored as received under /data/raw."], "/data/raw/  and  s3 raw/",
      [["Trip records", n(r.raw)]], ["Parquet", "CSV", "Docker shared storage", "AWS S3"], ["Count read back from S3: " + n(r.raw)]),
    bronze: S("Bronze layer", "Ingest the source into the lakehouse layout without altering it.", "/data/raw/yellow_tripdata_2025-01.parquet",
      ["Read raw Parquet with PySpark.", "Write with overwrite mode, keeping schema and every record.", "Read back and count."], "/data/bronze/yellow_taxi",
      [["Records", n(r.bronze)], ["Columns", m.columns.bronze]], ["PySpark", "Apache Spark", "Parquet", "Docker"], ["Bronze count equals raw count"]),
    silver: S("Silver layer", "Validate, flag and enrich trips so they are safe to aggregate.", "Bronze trips and the zone lookup",
      ["Split rows where drop-off is earlier than pickup into quarantine.", "Add has_negative_fare and has_zero_distance flags.", "Broadcast join the lookup for pickup and drop-off borough and zone."], "/data/silver/yellow_taxi",
      [["Records", n(r.silver)], ["Columns", m.columns.silver], ["Negative fares flagged", n(q.negativeFares)], ["Zero-distance trips flagged", n(q.zeroDistance)]],
      ["PySpark", "Broadcast join", "Parquet"], ["Timestamp order", "Exact duplicates: " + q.exactDuplicates, "Invalid zone IDs: " + q.invalidZoneIds]),
    quarantine: S("Quarantine", "Hold invalid rows for investigation instead of dropping them silently.", "Bronze trips",
      ["Filter: tpep_dropoff_datetime < tpep_pickup_datetime.", "Write the matching rows to their own Parquet dataset."], "/data/quarantine/yellow_taxi",
      [["Quarantined records", n(r.quarantined)]], ["PySpark", "Parquet", "AWS S3"], [n(r.silver) + " + " + r.quarantined + " = " + n(r.bronze)]),
    validated: S("Validated data", "The Silver dataset that passed the timestamp rule.", "Silver transformation",
      ["Suspicious values stay in the data and carry boolean flags.", "Enriched with four zone columns."], "/data/silver/yellow_taxi",
      [["Records", n(r.silver)], ["Rows carrying both flags", n(q.bothFlags)]], ["Parquet", "PySpark"], ["Count read back from S3: " + n(r.silver)]),
    gold: S("Gold layer", "Aggregate validated trips into business-ready datasets.", "/data/silver/yellow_taxi",
      ["Keep pickups from 1 January up to, but excluding, 1 February 2025.", "Build three aggregations.", "Negative-fare and zero-distance rows remain included."], "/data/gold/*",
      [["Trips in window", n(r.goldTrips)], ["Rows outside window", r.outsideWindow], ["Total revenue", usd(g.totalRevenue)]], ["PySpark", "Parquet"], ["Daily and zone totals reconcile"]),
    daily: S("Daily revenue", "Track trips and money collected per day.", "Silver trips in the January window",
      ["Group by pickup date.", "Count trips; sum fare, tips, tolls and total amount."], "/data/gold/daily_revenue",
      [["Rows", g.dailyRows], ["Highest day", "16 January: " + usd(g.topDay.revenue)], ["Trips that day", n(g.topDay.trips)]], ["PySpark", "Parquet"], ["Totals match popular pickup zones"]),
    hourly: S("Hourly demand", "Show when demand peaks across the day.", "Silver trips in the January window",
      ["Group by pickup hour (0 to 23) and count trips."], "/data/gold/hourly_demand",
      [["Rows", g.hourlyRows], ["Peak hour", "18:00"], ["Trips in peak hour", n(g.peakHourTrips)]], ["PySpark", "Parquet"], ["24 hourly counts add up to " + n(r.goldTrips)]),
    zones: S("Popular pickup zones", "Rank pickup zones by volume and revenue.", "Silver trips in the January window",
      ["Group by PULocationID, pickup borough and pickup zone.", "Count trips, sum total amount, order by trips."], "/data/gold/popular_pickup_zones",
      [["Rows", g.zoneRows], ["Top zone", "Midtown Center, Manhattan"], ["Trips from top zone", n(m.topZones[0].trips)]], ["PySpark", "Parquet"], ["Totals match daily revenue"]),
    sql: S("Spark SQL analytics", "Answer business questions on top of Gold.", "The three Gold datasets, registered as temporary views",
      ["Highest revenue days and demand hours.", "Top 10 pickup zones.", "Average amount per trip.", "Revenue by pickup borough."], "Query results printed by src/sql_analytics.py",
      [["Average amount per trip", usd(g.avgAmountPerTrip)]], ["Spark SQL"], ["Average derived as sum of revenue ÷ sum of trips"]),
    insights: S("Business insights", "Turn the aggregates into statements a stakeholder can act on.", "Spark SQL results",
      ["Demand peaks in the 18:00 hour.", "16 January earned the most.", "JFK Airport ranks fourth by trips and first by revenue among the top 10 zones by trips."], "Findings in the README and this site",
      [["Total revenue", usd(g.totalRevenue)], ["Average amount per trip", usd(g.avgAmountPerTrip)]], ["Spark SQL"], ["Every figure traces to a Gold dataset"]),
    s3: S("AWS S3 data lake", "Cloud storage for the pipeline's datasets.", "Raw, Bronze, Silver, Quarantine and Gold datasets",
      ["Datasets are uploaded under one prefix per layer.", "Spark reads them back through the Hadoop S3A connector.", "Credentials are read from the local AWS configuration, never stored in this site."], "raw/  bronze/  silver/  quarantine/  gold/",
      [["Silver read from S3", n(r.silver)], ["Quarantine read from S3", r.quarantined], ["Gold rows read from S3", g.dailyRows + " / " + g.hourlyRows + " / " + g.zoneRows]],
      ["AWS S3", "Hadoop S3A (hadoop-aws 3.3.2)", "Spark 3.3.0"], ["Record counts verified from S3", "Revenue and trip reconciliation run on S3 data"])
  };
})();
