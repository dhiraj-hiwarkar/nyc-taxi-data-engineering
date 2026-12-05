/* Single source of truth for every number shown on the site.
   Sources: repository README.md and saved outputs in notebooks/taxi_pipeline.ipynb. */
window.TAXI = window.TAXI || {};
TAXI.metrics = {
  period: "January 2025",
  records: { raw: 3475226, bronze: 3475226, silver: 3475102, quarantined: 124, outsideWindow: 22, goldTrips: 3475080 },
  columns: { bronze: 20, silver: 26 },
  quality: {
    negativeFares: 144118, zeroDistance: 90893, bothFlags: 14451,
    exactDuplicates: 0, invalidZoneIds: 0, nullOptionalFields: 540149
  },
  /* notebook: negative fares grouped by payment_type (Bronze) */
  paymentTypes: [
    { code: 0, label: "Flex Fare", total: 540149, negative: 84822 },
    { code: 1, label: "Credit card", total: 2444393, negative: 14 },
    { code: 2, label: "Cash", total: 390429, negative: 13802 },
    { code: 3, label: "No charge", total: 23773, negative: 8075 },
    { code: 4, label: "Dispute", total: 76481, negative: 37405 },
    { code: 5, label: "Unknown", total: 1, negative: 0 }
  ],
  gold: {
    dailyRows: 31, hourlyRows: 24, zoneRows: 261,
    totalRevenue: 89001305.87, avgAmountPerTrip: 25.61,
    peakHour: 18, peakHourTrips: 267949,
    topDay: { date: "2025-01-16", revenue: 3595649.52, trips: 138708 }
  },
  reconciliation: {
    daily: { trips: 3475080, revenue: 89001305.87 },
    zones: { trips: 3475080, revenue: 89001305.87 }
  },
  /* Hourly demand: all 24 rows (notebook output) */
  hourly: [93411,64483,43928,28491,20031,22549,50025,102579,141302,142870,148307,160063,175420,186125,202278,213689,217041,253511,267949,221055,194998,205972,182211,136792],
  /* Daily revenue: only the days saved in the repository. [day of January, trips, revenue]
     Run tools/export_metrics.py to supply all 31. */
  dailyCaptured: [
    [1,90186,2291578.36],[2,84827,2362472.62],[3,91247,2438738.61],[4,97804,2488944.14],[5,79623,2226023.25],
    [6,80119,2213580.40],[7,100637,2588959.81],[8,113892,2848283.24],[9,119279,3039178.33],[16,138708,3595649.52]
  ],
  /* Top 10 pickup zones by trips (notebook output) */
  topZones: [
    { zone: "Midtown Center", borough: "Manhattan", trips: 169977, revenue: 3892581.32 },
    { zone: "Upper East Side South", borough: "Manhattan", trips: 163702, revenue: 3152979.73 },
    { zone: "Upper East Side North", borough: "Manhattan", trips: 155644, revenue: 3068104.42 },
    { zone: "JFK Airport", borough: "Queens", trips: 146135, revenue: 10573046.57 },
    { zone: "Times Sq/Theatre District", borough: "Manhattan", trips: 125828, revenue: 3173675.64 },
    { zone: "Penn Station/Madison Sq West", borough: "Manhattan", trips: 119130, revenue: 2720326.24 },
    { zone: "Midtown East", borough: "Manhattan", trips: 117929, revenue: 2673870.64 },
    { zone: "Lincoln Square East", borough: "Manhattan", trips: 110583, revenue: 2313640.06 },
    { zone: "Upper West Side South", borough: "Manhattan", trips: 96614, revenue: 1972623.41 },
    { zone: "Midtown North", borough: "Manhattan", trips: 95905, revenue: 2223431.47 }
  ]
};
