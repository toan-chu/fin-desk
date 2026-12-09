"""Run against python -B -m http.server 8765 from web/, using local Chrome and Playwright."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ORIGIN = "http://127.0.0.1:8765"
ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "handoff" / "shots"
MEASURE = """() => {
  const table = document.querySelector('.reasons-scroll');
  let top = 0;
  for (let el = table; el; el = el.offsetParent) top += el.offsetTop;
  const visible = (el) => el.getClientRects().length && getComputedStyle(el).display !== 'none';
  const clipped = [...document.querySelectorAll(
    'button, .button, .chip, select, .sales-select summary, .map-options [role=option], .map-combo input, input[type=search]'
  )].filter(el => visible(el) && (
    el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
    || (el.tagName === 'SELECT' || el.tagName === 'INPUT' && !el.value) && (() => {
      const style = getComputedStyle(el);
      const context = document.createElement('canvas').getContext('2d');
      context.font = style.font;
      const label = el.tagName === 'SELECT' ? el.selectedOptions[0]?.text : el.value || el.placeholder;
      const content = el.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
      return label && context.measureText(label).width > content + 1;
    })()
  )).map(el => el.innerText || el.value || el.placeholder);
  return { width: [document.documentElement.scrollWidth, innerWidth],
    table: [top, table.offsetHeight, innerHeight],
    tableWidth: [table.scrollWidth, table.clientWidth],
    fonts: [document.fonts.check('600 14px Montserrat'), document.fonts.check('700 18px Quicksand')],
    clipped };
}"""


def control(page, act):
    return page.locator(f'[data-release="{act}"]')


def row(page, code):
    return page.locator(".reasons tbody tr").filter(has_text=code)


def language(page, lang):
    page.locator(f'[data-lang="{lang}"]').click()
    expect(page.locator("html")).to_have_attribute("lang", lang)


def check(page, label, desktop=False):
    page.evaluate("document.fonts.ready")
    result = page.evaluate(MEASURE)
    assert result["width"][0] <= result["width"][1], (label, result)
    assert all(result["fonts"]), (label, result)
    assert not result["clipped"], (label, result)
    assert result["tableWidth"][0] <= result["tableWidth"][1], (label, result)
    if desktop:
        top, height, viewport = result["table"]
        assert abs(top + height - viewport) <= 1, (label, result)
    print(f"{label} {json.dumps(result, ensure_ascii=False)}")


def shot(page, suffix):
    page.screenshot(path=SHOTS / f"20261209_FD-04_{suffix}.png", animations="disabled")


def open_demo(page, query):
    page.goto(f"{ORIGIN}/tests/desk.html?{query}")
    expect(page).to_have_title("Fin Desk · Test")
    expect(page.locator("#page-loader .loader i")).to_have_count(4)
    expect(page.locator("#desk")).to_be_visible()
    if "fatal" not in query:
        expect(page.locator("#fatal-box")).to_be_hidden()
    page.locator("#demo-controls").evaluate("(el) => el.hidden = true")


def finance(page, lang, width):
    open_demo(page, "role=fin")
    language(page, lang)
    publish_button = control(page, "publish")
    expect(publish_button).to_be_disabled()
    expect(control(page, "notify")).to_be_disabled()
    assert not page.evaluate("demo.count('invite')")
    admin = page.locator('[data-name="Admin"] input')
    admin.click()
    check(page, f"Dropdown FIN {lang} {width}")
    admin.press("ArrowDown")
    admin.press("Enter")
    last = page.locator('[data-name="Minh Cao"] input')
    last.fill("minh")
    expect(page.get_by_role("option").filter(has_text="Minh Cao")).to_be_visible()
    page.get_by_role("option").filter(has_text="Minh Cao").click()
    expect(publish_button).to_be_disabled()
    control(page, "save-map").click()
    expect(publish_button).to_be_enabled()
    expect(page.locator("#map-panel")).to_be_hidden()
    publish_button.click()
    first = row(page, "C001")
    expect(first).to_be_visible()
    expect(control(page, "notify")).to_be_enabled()
    assert page.evaluate("demo.count('invite')") == 1
    expect(page.locator(".reasons tbody tr").first).to_contain_text("C001")

    page.evaluate("demo.failTeams(true)")
    control(page, "notify").click()
    expect(page.locator('[data-step="notify"]')).to_contain_text("9/10")
    expect(page.locator('[data-step="notify"]')).to_contain_text("Binh Tran · Teams demo 503")
    control(page, "notify").click()
    expect(control(page, "confirm")).to_be_visible()
    control(page, "cancel").click()
    assert page.evaluate("demo.count('send')") == 9
    page.evaluate("demo.failTeams(false)")
    control(page, "notify").click()
    control(page, "confirm").click()
    expect(page.locator('[data-step="notify"]')).to_contain_text("10/10")
    assert page.evaluate("demo.count('send')") == 19
    person = page.locator('[data-sales="An Nguyen"]')
    if width >= 1100:
        person.click()
    else:
        page.locator(".sales-select summary").click()
        check(page, f"Sales filter FIN {lang} {width}", desktop=False)
        page.locator('[data-sales-option="An Nguyen"]').click()
    expect(page.locator(".filter-count")).not_to_have_text("0/60")
    expect(page.locator('[data-sales="An Nguyen"]')).to_have_attribute("aria-pressed", "true")
    if width >= 1100:
        page.locator('[data-sales=""]').click()
    else:
        page.locator(".sales-select summary").click()
        page.locator('[data-sales-option=""]').click()
    search = page.locator('[data-act="search"]')
    search.fill("CONG TY MAU 05")
    expect(row(page, "C005")).to_be_visible()
    search.fill("zzzzzz")
    expect(page.locator(".reason-empty button")).to_be_visible()
    if width == 1280:
        shot(page, "07_fin-vi-loc-rong" if lang == "vi" else "09_fin-en-loc-rong")
    page.locator(".reason-empty button").click()
    expect(page.locator(".filter-count")).to_have_text("60/60")
    page.locator('[data-reason="need"]').click()
    check(page, f"FIN {lang} {width}", desktop=width > 760)
    if (width, lang) in ((1280, "vi"), (1440, "en")):
        shot(page, "01_fin-vi" if lang == "vi" else "02_fin-en")
    shell = page.locator(".reasons-scroll")
    if width > 760:
        shell.evaluate("(el) => el.scrollTop = 1000")
        assert shell.evaluate("(el) => el.scrollTop") > 0
        assert page.evaluate("Math.abs(document.querySelector('.reasons th').getBoundingClientRect().top - document.querySelector('.reasons-scroll').getBoundingClientRect().top) < 2")
        shell.evaluate("(el) => el.scrollTop = 0")

    page.locator('[data-tab="run"]').click()
    expect(page.locator(".run-card")).to_have_count(4)
    expect(page.locator("#pane-run button.next")).to_have_count(1)
    page.locator("#run").click()
    expect(page.locator("#outcome")).to_contain_text("2026_W49_Credit_Report_Demo.xlsx")
    expect(page.locator("#steps .done")).to_have_count(5)
    page.locator("#rerun").click()
    expect(page.locator("#outcome")).to_contain_text("2026_W49_Credit_Report_Demo.xlsx")
    if lang == "vi" and width == 1280:
        shot(page, "08_chay-tuan-vi")
        page.locator('[data-tab="reasons"]').click()
        page.locator("table.reasons").evaluate("(el) => el.style.width = '1400px'")
        broken_table = page.evaluate(MEASURE)["tableWidth"]
        assert broken_table[0] > broken_table[1], broken_table
        print(f"Negative control table overflow {broken_table}: detected")
        page.locator(".reasons-scroll").evaluate("(el) => el.style.overflow = 'visible'")
        broken = page.evaluate(MEASURE)["width"]
        assert broken[0] > broken[1], broken
        print(f"Negative control overflow {broken}: detected")
        page.locator("table.reasons").evaluate("(el) => el.style.removeProperty('width')")
        page.locator(".reasons-scroll").evaluate("(el) => el.style.removeProperty('overflow')")
        check(page, f"FIN {lang} {width} restored", desktop=True)


def sales(page, lang, width):
    open_demo(page, "role=sales")
    language(page, lang)
    expect(page.locator("#tabs")).to_be_hidden()
    expect(page.locator("#rs-pub")).to_be_hidden()
    expect(page.locator(".reason-progress")).to_be_visible()
    a = row(page, "C001")
    b = row(page, "C034")
    expect(a).to_be_visible()
    expect(b).to_be_visible()
    expect(row(page, "C003")).to_have_count(0)
    check(page, f"Sales {lang} {width}", desktop=width > 760)
    if width == 375:
        assert a.locator("textarea").evaluate("(el) => getComputedStyle(el).fontSize") == "16px"
        shot(page, "03_sales-vi" if lang == "vi" else "04_sales-en")
    a.locator("textarea").fill("Bản nháp khách A")
    b.locator("textarea").fill("Lý do khách B")
    original = b.element_handle()
    b.locator("button").click()
    expect(b.locator(".spinner")).to_be_visible()
    expect(b.locator("textarea")).to_be_disabled()
    expect(b.locator(".chip.good")).to_be_visible()
    assert original.evaluate("(el) => el.isConnected")
    expect(a.locator("textarea")).to_have_value("Bản nháp khách A")
    search = page.locator('[data-act="search"]')
    search.fill("C034")
    expect(a).to_have_count(0)
    expect(b).to_have_count(0)  # Needs reason is re-evaluated when filters change.
    page.locator(".reason-empty button").click()
    expect(a.locator("textarea")).to_have_value("Bản nháp khách A")
    language(page, "en" if lang == "vi" else "vi")
    expect(a.locator("textarea")).to_have_value("Bản nháp khách A")
    language(page, lang)

    page.evaluate("demo.setReason('C001', 'Đã lưu từ nơi khác')")
    a.locator("button").click()
    expect(a.locator(".inline-feedback")).to_contain_text("Đã lưu từ nơi khác")
    expect(a.locator("textarea")).to_have_value("Bản nháp khách A")
    assert page.evaluate("demo.historyLength()") == 1
    if width == 375:
        a.scroll_into_view_if_needed()
        shot(page, "05_sales-vi-xung-dot" if lang == "vi" else "10_sales-en-xung-dot")
    a.locator("button").click()
    expect(a.locator(".chip.good")).to_be_visible()
    assert page.evaluate("demo.historyLength()") == 2

    a.locator("textarea").fill("Thử tài khoản thiếu quyền")
    page.evaluate("demo.deny(true)")
    a.locator("button").click()
    expect(a.locator(".inline-feedback")).to_contain_text("quyền sửa" if lang == "vi" else "cannot edit")
    page.evaluate("demo.deny(false)")
    page.evaluate("demo.lock()")
    a.locator("button").click()
    expect(a.locator("textarea")).to_have_attribute("readonly", "")
    expect(b.locator("textarea")).to_have_attribute("readonly", "")
    expect(a.locator("textarea")).to_have_value("Thử tài khoản thiếu quyền")
    if width == 375:
        a.scroll_into_view_if_needed()
        shot(page, "11_sales-vi-tuan-khoa" if lang == "vi" else "06_sales-en-tuan-khoa")
    assert page.evaluate("demo.historyLength()") == 2
    page.locator('[data-act="reload"]').click()
    expect(page.locator("#reasons-title")).to_contain_text("W50")
    expect(a.locator("textarea")).to_be_editable()
    expect(a.locator("textarea")).not_to_have_value("Thử tài khoản thiếu quyền")


def states(page, lang):
    open_demo(page, "role=sales&slow")
    expect(page.locator(".reason-empty .loader")).to_be_visible()
    expect(page.locator(".reason-empty .loader i")).to_have_count(4)
    expect(row(page, "C001")).to_be_visible()
    open_demo(page, "role=sales&complete")
    language(page, lang)
    expect(page.locator(".empty-copy")).to_contain_text("Đã đủ lý do" if lang == "vi" else "All reasons entered")
    open_demo(page, "role=sales&empty")
    expect(page.locator(".empty-copy")).to_contain_text("Không có khách" if lang == "vi" else "no customers")
    open_demo(page, "role=sales")
    expect(row(page, "C001")).to_be_visible()
    row(page, "C001").locator("textarea").fill("Thử dòng biến mất")
    page.evaluate("demo.remove('C001')")
    row(page, "C001").locator("button").click()
    expect(row(page, "C001").locator(".inline-feedback")).to_contain_text("Không còn khách" if lang == "vi" else "no longer in the report")
    for role in ("sales", "fin"):
        open_demo(page, f"role={role}&published&fatal")
        expect(page.locator("#fatal-box")).to_be_visible()
        expect(page.locator("#fatal")).to_contain_text("report-demo")
        other = "en" if lang == "vi" else "vi"
        language(page, other)
        expect(page.locator("#fatal")).to_contain_text("Cannot open" if other == "en" else "Không mở được")
        language(page, lang)
        page.evaluate("demo.failRead(false)")
        page.locator('[data-act="reload"]').click()
        expect(page.locator("#fatal-box")).to_be_hidden()
        expect(row(page, "C001")).to_be_visible()


def motion(page):
    open_demo(page, "role=fin&prepared&published")
    cdp = page.context.new_cdp_session(page)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    first = row(page, "C001")
    expect(first).to_be_visible()
    first.evaluate("""el => {
      el.addEventListener('pointerover', () => {
        const start = performance.now();
        requestAnimationFrame(() => window.hoverToFrame = performance.now() - start);
      }, {once: true});
    }""")
    first.hover()
    page.wait_for_function("window.hoverToFrame !== undefined")
    result = page.evaluate("""async () => {
      const samples = await new Promise(resolve => {
        let last = 0;
        const times = [];
        function frame(now) {
          if (last) times.push(now - last);
          last = now;
          if (times.length < 20) requestAnimationFrame(frame);
          else resolve(times);
        }
        requestAnimationFrame(frame);
        document.querySelector('[data-reason="all"]').click();
      });
      return { hoverToFrameMs: Math.round(window.hoverToFrame * 10) / 10,
        animationIntervals: samples.length, intervalsOver25ms: samples.filter(n => n > 25).length };
    }""")
    print(f"CPU ×4 {json.dumps(result)}")
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--headed", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as p:
        chrome = Path(os.environ["ProgramFiles"]) / "Google" / "Chrome" / "Application" / "chrome.exe"
        browser = p.chromium.launch(executable_path=chrome, headless=not args.headed)
        print(f"Chrome {browser.version} · SharePoint fixture only")
        for lang in ("vi", "en"):
            for width, height in ((1280, 720), (1440, 900), (375, 812)):
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
                outside = []
                errors = []

                def block_external(route):
                    if route.request.url.startswith(ORIGIN + "/"):
                        route.continue_()
                    else:
                        outside.append(route.request.url)
                        route.abort()

                page.route("**/*", block_external)
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("dialog", lambda dialog: (errors.append(dialog.message), dialog.dismiss()))
                page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
                finance(page, lang, width)
                sales(page, lang, width)
                assert outside == [], outside
                assert errors == [], errors
                page.close()
            page = browser.new_page(viewport={"width": 375, "height": 812})
            states(page, lang)
            page.close()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        motion(page)
        page.close()
        print("PASS: FIN 6 flows · Sales 6 flows · empty, complete, missing and fatal in both languages")


if __name__ == "__main__":
    main()
