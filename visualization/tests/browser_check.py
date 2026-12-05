"""Drive the site in headless Chromium: demo controls, panels, layout, errors."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parents[1] / "index.html").as_uri()
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
results = []
def check(name, ok):
    results.append(ok)
    print("PASS" if ok else "FAIL", name)

with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height, motion in ((1440, 900, "no-preference"), (820, 1180, "no-preference"),
                                  (390, 844, "no-preference"), (320, 700, "reduce")):
        page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(URL)
        page.wait_for_timeout(1800)
        tag = f"[{width}px {motion}]"
        state = lambda: page.evaluate("[TAXI.demoApi.state, TAXI.demoApi.step]")
        check(f"{tag} KPI counters settle", page.locator(".kpi strong").first.inner_text() == "3,475,226"
              and page.locator(".kpi.wide strong").inner_text() == "$89,001,305.87")
        check(f"{tag} no horizontal scroll", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        if SHOTS: page.screenshot(path=str(SHOTS / f"{width}-top.png"))
        ids = page.eval_on_selector_all("#diagram [data-id]", "e => e.map(x => x.dataset.id)")
        opened = 0
        for i in ids:
            page.locator(f'#diagram [data-id="{i}"]').focus()
            page.keyboard.press("Enter")
            opened += page.locator("#panel.open h4").count() == 7
            page.keyboard.press("Escape")
        check(f"{tag} all {len(ids)} stages open a full panel", len(ids) == 14 and opened == 14)
        page.locator('#diagram [data-id="bronze"]').click()
        page.wait_for_timeout(400)
        if SHOTS: page.screenshot(path=str(SHOTS / f"{width}-panel.png"))
        page.click("#panel-close")
        page.click("#btn-run"); page.wait_for_timeout(500)
        check(f"{tag} run starts", state() == ["running", 0])
        page.click("#btn-pause"); before = state(); page.wait_for_timeout(3300)
        check(f"{tag} pause holds", state() == before and before[0] == "paused")
        page.click("#btn-resume"); page.wait_for_timeout(2800)
        check(f"{tag} resume advances", state()[1] >= 1)
        page.click("#btn-restart")
        check(f"{tag} restart", state() == ["running", 0])
        page.click("#btn-reset")
        check(f"{tag} reset", state() == ["idle", -1] and page.locator("#diagram .active").count() == 0)
        page.click("#btn-play")
        check(f"{tag} play", state()[0] == "running")
        page.locator("#step-list button").nth(4).evaluate("e => e.click()"); page.wait_for_timeout(2000)
        check(f"{tag} validation step lists checks", page.locator("#demo-checks li").count() == 5)
        page.evaluate("TAXI.demoApi.jump(6)"); page.click("#btn-resume"); page.wait_for_timeout(700)
        if SHOTS:
            page.evaluate("document.querySelector('#architecture').scrollIntoView({behavior:'instant'})")
            page.wait_for_timeout(200); page.screenshot(path=str(SHOTS / f"{width}-demo.png"))
        page.evaluate("document.querySelector('#architecture').scrollIntoView({behavior:'instant'}); TAXI.demoApi.jump(8)")
        page.wait_for_timeout(1200)
        check(f"{tag} view follows active stage, Pause stays on screen", page.evaluate("""() => {
            const n = document.querySelector('#diagram [data-id="sql"]').getBoundingClientRect(),
                  c = document.querySelector('#btn-pause').getBoundingClientRect();
            return n.top >= 0 && n.bottom <= innerHeight && c.top >= 0 && c.bottom <= innerHeight; }"""))
        if SHOTS: page.screenshot(path=str(SHOTS / f"{width}-follow.png"))
        page.evaluate("TAXI.demoApi.reset()")
        page.locator("label:has(input[name=speed][value='2'])").click()
        page.click("#btn-play"); page.wait_for_timeout(14600)
        check(f"{tag} fast demo completes", state() == ["complete", 9])
        page.locator("label:has(input[name=zonemetric][value=revenue])").click()
        check(f"{tag} zone toggle ranks JFK first", "JFK" in page.locator("#chart-zones .name").first.inner_text())
        movers = page.eval_on_selector_all(".mover", "e => e.filter(x => x.style.display !== 'none').length")
        check(f"{tag} particles respect motion setting", movers == 0 if motion == "reduce" else movers > 0)
        broken = page.eval_on_selector_all("nav a", "a => a.filter(x => !document.querySelector(x.hash)).length")
        check(f"{tag} navigation targets exist", broken == 0)
        if SHOTS: page.screenshot(path=str(SHOTS / f"{width}-full.png"), full_page=True)
        check(f"{tag} no script errors {errors}", not errors)
        page.close()
    browser.close()
print(f"\n{sum(results)}/{len(results)} checks passed")
raise SystemExit(0 if all(results) else 1)
