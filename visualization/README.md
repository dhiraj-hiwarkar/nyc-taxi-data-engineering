# Pipeline visualization

An interactive, animated walkthrough of the NYC Yellow Taxi batch pipeline. Plain HTML, CSS, SVG and JavaScript: no build step and no packages. Web fonts load from Google Fonts, with system fonts as fallback.

The demo is a visual presentation. It does not run Spark jobs or connect to AWS.

## Run locally

From the repository root:

```bash
python -m http.server 8000 --directory visualization
```

Open http://localhost:8000. Opening `visualization/index.html` directly also works.

## Fill in the daily and borough charts

The repository saves daily revenue for 10 of the 31 days (1–9 and 16 January) and no borough output, so the site shows only those. To add the rest from your own Gold data:

```bash
pip install pandas pyarrow
python visualization/tools/export_metrics.py --gold /data/gold
```

`--gold` is the folder holding `daily_revenue/` and `popular_pickup_zones/`. Run it where that folder is visible (for example inside your Spark or Jupyter container). If you only have the S3 copy, download it first with `aws s3 sync s3://<your-bucket>/gold ./gold_local` and pass `--gold ./gold_local`.

The script refuses to write unless both datasets total 3,475,080 trips and $89,001,305.87. Commit the updated `js/content/gold_export.js`.

## Publish with GitHub Pages

GitHub's branch publishing serves only the repository root or `/docs`, so this folder is deployed by the workflow in `.github/workflows/deploy-visualization.yml`.

1. Commit and push:
   ```bash
   git add visualization .github/workflows/deploy-visualization.yml
   git commit -m "Add interactive pipeline visualization"
   git push
   ```
2. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Deploy visualization** and run it (**Run workflow**) if the first run happened before step 2.
4. The site is served at `https://dhiraj-hiwarkar.github.io/nyc-taxi-data-engineering/`.

## Structure

| Path | Contents |
|---|---|
| `index.html` | Page structure and section copy |
| `css/` | Layout styles and diagram styles |
| `js/content/metrics.js` | Project metrics and chart data |
| `js/content/stages.js` | Stage inspector content |
| `js/diagram.js` | SVG layouts, nodes and connectors |
| `js/demo.js` | Walkthrough steps, controls and particle motion |
| `js/panel.js`, `js/charts.js`, `js/main.js` | Inspector, charts, page wiring |
| `tools/export_metrics.py` | Optional Gold export |
| `tests/` | Metric and browser checks |

Some figures also appear as written copy in `index.html` (headline, SQL captions, accounting check). If the data changes, update those too.

Metrics live in `js/content/` because the repository `.gitignore` excludes anything named `data/` or `config`.

## Checks

```bash
python visualization/tests/verify_metrics.py          # numbers against the repo
pip install playwright && playwright install chromium
python visualization/tests/browser_check.py           # interactions and layout
```

## Security

No credentials, access keys or bucket names are used by this site.
