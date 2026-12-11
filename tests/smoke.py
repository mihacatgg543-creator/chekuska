"""Serve the repository on localhost port 8055. Run with python tests/smoke.py after installing Playwright and Chromium."""

from shutil import which

from playwright.sync_api import sync_playwright


def check_page(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:8055/")
    page.emulate_media(reduced_motion="reduce")
    choices = page.locator(".choice")
    for width in (1280, 800, 390, 320):
        page.set_viewport_size({"width": width, "height": 880})
        for i in range(3):
            choices.nth(i).click()
            assert choices.nth(i).get_attribute("aria-pressed") == "true"
            assert page.evaluate("document.documentElement.scrollWidth") == width
            assert " ".join(page.locator("h1").inner_text().split()) == choices.nth(i).inner_text()

    canvas = page.locator("canvas")
    canvas.press("ArrowRight")
    assert canvas.get_attribute("aria-valuenow") == "15"
    page.locator("#details").click()
    assert "лайма" in page.locator("#ingredients").inner_text()
    page.locator("#close").click()

    for i, row in enumerate([[0, 1, 2], [0, 1, 1], [2, 2, 2]]):
        for j, expected in enumerate(row):
            page.locator("[name=taste]").nth(i).check()
            page.locator("[name=note]").nth(j).check()
            page.locator("form button").click()
            assert page.locator("dialog").is_visible()
            assert page.locator("#name").inner_text() == choices.nth(expected).inner_text(), (i,j,page.locator("#name").inner_text())
            page.keyboard.press("Escape")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which("chromium"))
        check_page(browser.new_page())
        browser.close()
        print("OK: 4 widths, 3 flavors, rotation, details, 9 recommendations")
