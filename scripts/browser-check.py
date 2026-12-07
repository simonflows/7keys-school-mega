"""Verify unified school-mega portal across all 15 site versions on port 4200."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:4200/'
SCREENSHOTS = ROOT / 'docs' / 'screenshots'
SCREENSHOTS.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    ctx = browser.new_context(viewport={'width': 1280, 'height': 850})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.set_default_timeout(6000)

    # Default opens updated v15 final site (no #clubs, drifting z-index:0 bg canvas)
    assert page.goto(BASE).status == 200
    page.wait_for_selector('#frame-v15')
    frame15 = page.frame_locator('#frame-v15')
    frame15.locator('h1').wait_for(state='visible')
    assert frame15.locator('#clubs').count() == 0
    assert frame15.locator('#seven-keys .v14-sheet-tags').count() == 0
    assert frame15.locator('.v15-bg-canvas .v15-bg-pattern').count() == 1
    assert page.locator('#active-badge').inner_text().strip() == 'v15'
    assert page.locator('#evo-strip').is_visible()
    page.screenshot(path=str(SCREENSHOTS / 'mega-1280.png'))

    # Open version dropdown menu: verify v8-v15 drawer + early versions
    page.locator('#version-menu-btn').click()
    assert page.locator('#version-popover').is_visible()
    assert page.locator('#evo-drawer [data-select-version]').count() == 8
    assert page.locator('.mega-early-list [data-select-version]').count() == 7
    page.screenshot(path=str(SCREENSHOTS / 'mega-menu-open.png'))

    # Switch through all 15 versions across evolution & early builds
    for vid in ['v14', 'v13', 'v12', 'v11', 'v10', 'v9', 'v8', 'v7', 'v6', 'v5', 'v4', 'v3', 'v1', 'drafts']:
        page.locator(f'#version-popover [data-select-version="{vid}"]').click()
        frame = page.locator(f'#frame-{vid}')
        frame.wait_for(state='visible')
        page.frame_locator(f'#frame-{vid}').locator('h1').first.wait_for(state='visible')
        page.locator('#version-menu-btn').click()

    # Back to v15 via evolution drawer, test width toggle & bar collapse
    page.locator('#evo-drawer [data-select-version="v15"]').click()
    assert page.locator('#active-badge').inner_text().strip() == 'v15'
    page.locator('[data-width="phone"]').click()
    assert page.locator('#mega-stage').get_attribute('data-width') == 'phone'
    page.screenshot(path=str(SCREENSHOTS / 'mega-390.png'))
    page.locator('[data-width="wide"]').click()

    page.locator('#collapse-bar').click()
    assert page.locator('#restore-bar').is_visible()
    page.locator('#restore-bar').click()
    assert page.locator('#mega-bar').is_visible()

    browser.close()

if errors:
    print('\n'.join(dict.fromkeys(errors)))
    sys.exit(1)

print('PASS school-mega: v15 default, menu with v8-v15 evolution drawer + 7 early versions, phone preview, collapse toggle, 0 errors.')
