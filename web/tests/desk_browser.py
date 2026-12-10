"""Run against python -B -m http.server 8765 from web/, using local Chrome and Playwright."""
import argparse
import json
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ORIGIN = "http://127.0.0.1:8765"
ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "handoff" / "shots"
MEASURE = """() => {
  const table = document.querySelector('.reasons-scroll');
  let top = 0;
  for (let el = table; el; el = el.offsetParent) top += el.offsetTop;
  const body = [...document.querySelectorAll('.ov-body')].find((el) => el.getClientRects().length);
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
    page: [document.documentElement.scrollHeight, innerHeight],
    board: body ? [body.scrollHeight, body.clientHeight] : null,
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


def shot(page, ticket, suffix):
    page.screenshot(path=SHOTS / f"20261209_{ticket}_{suffix}.png", animations="disabled")


def tab(page, name):
    page.locator(f'[data-tab="{name}"]').click()
    expect(page.locator(f'[data-tab="{name}"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator(f"#pane-{name}")).to_be_visible()


def fits(page, label):
    """Bảng điều khiển nằm gọn một màn hình: trang không cuộn, khung nội dung không tràn."""
    result = page.evaluate(MEASURE)
    assert result["page"][0] <= result["page"][1] + 1, (label, result)
    assert result["board"] and result["board"][0] <= result["board"][1] + 1, (label, result)
    print(f"{label} fits {result['board']}")


def access(page, lang, width):
    """Tab Phân quyền: gợi ý tên, bỏ qua tên không phải Sales, chọn quản lý, lưu một lần."""
    tab(page, "people")
    # danh bạ kiểu thật: không tự điền; mở ô thì hai tài khoản trùng tên gọi "minh" đứng đầu, trước "Bỏ qua"
    minh = page.locator('.people-table tr[data-name="Cao Văn Minh"] input[data-kind=sales]')
    expect(minh).to_have_class(re.compile("need-link"))
    expect(minh).to_have_value("")
    minh.click()
    options = page.locator(f"#{minh.get_attribute('aria-controls')} [role=option]")
    expect(options.nth(0)).to_contain_text("max.minh@example.test")
    expect(options.nth(1)).to_contain_text("mia.minh@example.test")
    expect(options.nth(0)).to_contain_text("Trùng tên gọi" if lang == "vi" else "Same given name")
    expect(options.nth(2)).to_contain_text("Bỏ qua" if lang == "vi" else "Skip")
    expect(options.nth(3)).not_to_contain_text("Trùng tên gọi" if lang == "vi" else "Same given name")
    check(page, f"Picker match {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-05", "04_trung-ten-goi-vi")
    minh.press("ArrowDown")
    minh.press("Enter")
    expect(minh).to_have_value("Max | Demo")
    admin = page.locator('.people-table tr[data-name="Admin"] input[data-kind=sales]')
    expect(admin).to_have_class(re.compile("need-link"))
    admin.click()
    expect(page.get_by_role("option").first).to_contain_text("Bỏ qua" if lang == "vi" else "Skip")
    check(page, f"Picker {lang} {width}")
    admin.press("ArrowDown")
    admin.press("Enter")
    expect(admin).to_have_value("Bỏ qua (không phải Sales)" if lang == "vi" else "Skip (not Sales)")
    manager = page.locator('.people-table tr[data-name="Em Phan"] input[data-kind=manager]')
    manager.fill("salesleader")
    # khung bảng cuộn khi đang gõ: danh sách gợi ý phải bám theo ô, không đóng và không xoá chữ đã gõ
    page.locator(".people-names .table-wrap").evaluate("(el) => el.dispatchEvent(new Event('scroll'))")
    expect(manager).to_have_attribute("aria-expanded", "true")
    expect(manager).to_have_value("salesleader")
    manager.press("ArrowDown")
    manager.press("Enter")
    expect(manager).to_have_value("Trưởng nhóm Sales mẫu")
    check(page, f"Access {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-05", "01_phan-quyen-vi")
    page.locator('#pane-people [data-act="save"]').click()
    expect(page.locator(".people-status")).to_contain_text("Đã lưu" if lang == "vi" else "saved")
    saved = page.evaluate("({ s: demo.salesmen(), t: demo.team() })")
    assert saved["s"]["names"]["Admin"] == {"skip": True}, saved["s"]["names"]["Admin"]
    assert saved["s"]["names"]["Cao Văn Minh"]["upn"] == "max.minh@example.test"
    assert saved["t"]["managers"]["demo5@example.test"]["upn"] == "salesleader@example.test"
    expect(page.locator(".people-names .chip.good")).to_contain_text("11/11")


def notify(page, lang, width):
    """Bước gửi: xem trước không gửi gì; thiếu quyền thư thì không gửi gì; lỗi một thư vẫn gửi phần còn lại; gửi lại phải xác nhận."""
    step = page.locator('[data-step="notify"]')
    control(page, "preview").click()
    preview = page.locator("#notify-preview")
    expect(preview).to_be_visible()
    expect(preview).to_contain_text("Trưởng FIN mẫu")
    expect(preview).to_contain_text("Giám đốc mẫu")
    expect(preview.locator(".np-sample")).to_contain_text("2026-W49")
    assert page.evaluate("[demo.count('send'), demo.mails().length]") == [0, 0]
    if width == 1280 and lang == "vi":
        shot(page, "FD-05", "02_xem-truoc-thu")
    page.evaluate("demo.noMailConsent(true)")
    control(page, "notify").click()
    expect(step).to_contain_text("Mail.Send")
    assert page.evaluate("[demo.count('send'), demo.mails().length]") == [0, 0]
    page.evaluate("demo.noMailConsent(false); demo.failMail(true)")
    control(page, "notify").click()
    expect(step).to_contain_text("Teams 10/10 · " + ("Thư" if lang == "vi" else "Email") + " 9/10")
    expect(step).to_contain_text("demo 503")
    assert page.evaluate("[demo.count('send'), demo.mails().length]") == [10, 10]
    if width == 1280 and lang == "vi":
        shot(page, "FD-05", "03_gui-thieu-mot-thu")
    control(page, "notify").click()
    expect(control(page, "confirm")).to_be_visible()
    control(page, "cancel").click()
    assert page.evaluate("[demo.count('send'), demo.mails().length]") == [10, 10]
    page.evaluate("demo.failMail(false)")
    control(page, "notify").click()
    control(page, "confirm").click()
    expect(step).to_contain_text("Teams 10/10 · " + ("Thư" if lang == "vi" else "Email") + " 10/10")
    mails = page.evaluate("demo.mails()")
    assert len(mails) == 21, len(mails)
    to = lambda m, key: [r["emailAddress"]["address"] for r in m[key]]
    first = next(m for m in mails if to(m, "toRecipients") == ["demo1@example.test"])
    assert to(first, "ccRecipients") == ["salesleader@example.test", "headfin@example.test"], first
    leaders = mails[-1]
    assert (to(leaders, "toRecipients"), to(leaders, "ccRecipients")) == (["ceo@example.test"], ["headfin@example.test"]), leaders
    assert all("finance@example.test" not in to(m, "toRecipients") + to(m, "ccRecipients") for m in mails)
    # Gửi thử (FD-11): mọi tin và thư chỉ tới người thử, không CC, có nhãn thử; số đã gửi thật không đổi
    before = page.evaluate("[demo.count('send'), demo.mails().length]")
    page.locator("#test-to").select_option("headfin@example.test")
    control(page, "test").click()
    expect(step).to_contain_text(("Đã gửi thử tới" if lang == "vi" else "Test sent to") + " Trưởng FIN mẫu")
    after = page.evaluate("[demo.count('send'), demo.mails().length]")
    assert after == [before[0] + 10, before[1] + 11], (before, after)
    tag = "[Thử] " if lang == "vi" else "[Test] "
    for m in page.evaluate("demo.mails()")[before[1]:]:
        assert to(m, "toRecipients") == ["headfin@example.test"] and not m["ccRecipients"] and m["subject"].startswith(tag), m["subject"]
    expect(step).to_contain_text("Teams 10/10 · " + ("Thư" if lang == "vi" else "Email") + " 10/10")
    if width == 1280 and lang == "vi":
        shot(page, "FD-11", "01_gui-thu-vi")
    page.locator("#test-to").select_option("finance@example.test")
    control(page, "test").click()
    expect(step).to_contain_text("Không thử Teams" if lang == "vi" else "Teams not tested")
    assert page.evaluate("[demo.count('send'), demo.mails().length]") == [after[0], after[1] + 11]


def board(page, lang, width):
    """Credit Dashboard (FD-06, FD-08): 8 ô số, bộ lọc chung, 6 mục, trang Sales, đổi kiểu xem, in đủ 6 mục."""
    tab(page, "overview")
    expect(page.locator(".ov-tiles.eight .tile")).to_have_count(8)
    expect(page.locator(".line-chart svg")).to_be_visible()
    if width > 760:
        fits(page, f"Overview {lang} {width}")
    check(page, f"Overview {lang} {width}")
    if (width, lang) in ((1280, "vi"), (1440, "en")):
        shot(page, "FD-08", "01_tong-quan-vi" if lang == "vi" else "02_tong-quan-en")
    total = page.locator(".ov-tiles .tile-value").first
    now = total.inner_text()
    expect(page.locator(".ov-period")).to_contain_text("30/11")
    page.locator(".ov-week select").select_option(label="2026-W48")
    expect(page.locator(".ov-period")).to_contain_text("23/11")
    expect(total).not_to_have_text(now)
    page.locator(".ov-week select").select_option(label="2026-W49")
    expect(total).to_have_text(now)
    small = page.evaluate("""() => [...document.querySelectorAll('#pane-overview *')]
      .filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
        && el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < 11)
      .map((el) => el.textContent.trim().slice(0, 30))""")
    assert not small, (f"text under 11px {lang} {width}", small)
    # bộ lọc chung: chọn một tuổi nợ trên biểu đồ (bằng phím) là lọc; ô số vẫn là số cả công ty, có dòng nhắc
    count = page.locator(".ov-count")
    expect(count).to_contain_text("60/60")
    arc = page.locator('[data-card="ovAge"] [data-action="bucket:5"]')
    arc.focus()
    page.keyboard.press("Enter")
    expect(page.locator('[data-filter="bucket"]')).to_have_value("5")
    expect(count).not_to_contain_text("60/60")
    expect(page.locator(".ov-filter-note")).to_be_visible()
    expect(total).to_have_text(now)
    # đổi kiểu xem từng thẻ
    page.locator('[data-card-view="ovAge:table"]').click()
    expect(page.locator('[data-card="ovAge"] .data-table')).to_be_visible()
    page.locator('[data-card-view="ovTrend:bar"]').click()
    expect(page.locator('[data-card="ovTrend"] .col-chart svg')).to_be_visible()
    check(page, f"Views {lang} {width}")
    page.locator('[data-card-view="ovAge:donut"]').click()
    page.locator('[data-card-view="ovTrend:line"]').click()
    page.locator(".ov-filterbar [data-action=clear]").click()
    expect(count).to_contain_text("60/60")
    # Sales: bấm một Sales là mở trang riêng, bộ lọc chung đổi theo, áp cho cả mục Khách hàng
    page.locator('[data-section="sales"]').click()
    page.locator(".ov-sales-table .ov-row").filter(has_text="Chi Le").click()
    expect(page.locator(".ov-sales-head h2")).to_have_text("Chi Le")
    expect(page.locator('[data-filter="sales"]')).to_have_value("Chi Le")
    expect(page.locator('.ov-body[data-view="sales"] .ov-tiles .tile')).to_have_count(4)
    expect(page.locator('[data-card="sdAge"] .donut')).to_be_visible()
    check(page, f"Sales page {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-08", "03_trang-sales-vi")
    page.locator('[data-section="customers"]').click()
    expect(count).not_to_contain_text("60/60")
    expect(page.locator(".ov-row").first).to_contain_text("Chi Le")
    page.locator('[data-section="sales"]').click()
    page.locator('[data-action="sales-all"]').click()
    expect(page.locator(".ov-sales-head")).to_have_count(0)
    expect(page.locator('[data-filter="sales"]')).to_have_value("")
    # khách: chi tiết có thêm biểu đồ tuổi nợ và ai đang phụ trách
    page.locator('[data-section="customers"]').click()
    expect(page.locator(".ov-row")).to_have_count(60)
    page.locator(".ov-row").filter(has_text="C004").click()
    expect(page.locator(".ov-detail")).to_be_visible()
    expect(page.locator(".ov-detail .signals li")).to_have_count(7)
    expect(page.locator('.ov-detail [data-card="custAge"] .donut')).to_be_visible()
    expect(page.locator('.ov-detail [data-card="custWho"] .donut')).to_be_visible()
    check(page, f"Customers {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-08", "04_chi-tiet-khach-vi")
    # bấm người phụ trách trong chi tiết khách là mở trang riêng của Sales đó; quay về thì bỏ lọc Sales
    who = page.locator('.ov-detail [data-card="custWho"] [data-action^="sales:"]').first
    name = who.get_attribute("data-action").split(":", 1)[1]
    who.focus()
    page.keyboard.press("Enter")
    expect(page.locator(".ov-sales-head h2")).to_have_text(name)
    page.locator('[data-action="sales-all"]').click()
    expect(count).to_contain_text("60/60")
    # Phải trả: bộ lọc khách tắt và nói lý do; 15 vendor lớn nhất, 7 vendor + phần còn lại
    page.locator('[data-section="payables"]').click()
    expect(page.locator('[data-card="pTop"] .bl-row')).to_have_count(12)
    expect(page.locator('[data-card="pShare"] .arc')).to_have_count(8)
    expect(page.locator('[data-filter="q"]')).to_be_disabled()
    expect(page.locator(".ov-filter-note")).to_be_visible()
    check(page, f"Payables {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-08", "05_phai-tra-vi")
    # Dòng tiền: kênh thu, 10 khách trả nhiều nhất, 10 vendor được trả nhiều nhất
    page.locator('[data-section="cash"]').click()
    expect(page.locator('[data-card="chChannels"] .arc')).to_have_count(4)
    expect(page.locator('[data-card="chPayers"] .bl-row')).to_have_count(8)
    expect(page.locator('[data-card="chPaid"] .bl-row')).to_have_count(5)
    expect(page.locator('[data-filter="q"]')).to_be_enabled()
    check(page, f"Cash {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-08", "06_dong-tien-vi")
    for section in ("sales", "risk", "overview"):
        page.locator(f'[data-section="{section}"]').click()
        expect(page.locator(f'.ov-body[data-view="{section}"]')).to_be_visible()
        check(page, f"{section} {lang} {width}")
    # In / Lưu PDF: đủ 6 mục; in xong thì bản in được dọn
    page.evaluate("window.print = () => { window.printed = [...document.querySelectorAll('.ov-print .print-section > h2')].map((h) => h.textContent); }")
    page.locator(".ov-print-button").click()
    printed = page.evaluate("window.printed")
    assert len(printed) == 6, printed
    if width == 1280 and lang == "vi":
        page.emulate_media(media="print")
        page.screenshot(path=SHOTS / "20261209_FD-08_07_ban-in-vi.png", full_page=True, animations="disabled")
        page.emulate_media(media="screen")
    page.evaluate("dispatchEvent(new Event('afterprint'))")
    expect(page.locator(".ov-print")).to_be_hidden()
    expect(page.locator("body")).not_to_have_class(re.compile("printing"))
    print(f"Print {lang} {width}: {len(printed)} sections")


def modules(page, lang, width):
    """Tab lớn (FD-09): chỉ người mở được thư mục mới thấy Incentive, PnL; trang trống; về Công nợ giữ nguyên tab con."""
    def checked():
        page.wait_for_function("window.moduleChecks >= 2")

    open_demo(page, "role=fin&tab=reasons")
    language(page, lang)
    nav = page.locator("#modules")
    expect(nav).to_be_visible()
    expect(nav.locator("button:visible")).to_have_count(3)
    expect(page.locator('[data-module="debtor"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator('[data-tab="overview"]')).to_have_text("Credit Dashboard")
    page.locator('[data-module="incentive"]').click()
    expect(page.locator("#pane-incentive")).to_be_visible()
    expect(page.locator("#pane-incentive")).to_contain_text("Fin/IncentiveCalculation")
    expect(page.locator("#tabs")).to_be_hidden()
    expect(page.locator("#pane-reasons")).to_be_hidden()
    check(page, f"Incentive {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-09", "01_tab-incentive-vi")
    if width == 375 and lang == "vi":
        shot(page, "FD-09", "02_tab-lon-dien-thoai-vi")
    page.locator('[data-module="pnl"]').click()
    expect(page.locator("#pane-pnl")).to_contain_text("Fin/PnL")
    expect(page.locator("#pane-incentive")).to_be_hidden()
    page.locator('[data-module="debtor"]').click()
    expect(page.locator('[data-tab="reasons"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#pane-reasons")).to_be_visible()
    expect(page.locator("#pane-pnl")).to_be_hidden()
    for query, shown in (("role=fin&modules=incentive", 2), ("role=fin&modulesFail", 2), ("role=fin&modules=none", 0), ("role=sales", 0)):
        open_demo(page, query)
        checked()
        if shown:
            expect(nav.locator("button:visible")).to_have_count(shown)
            expect(page.locator('[data-module="pnl"]')).to_be_hidden()
        else:
            expect(nav).to_be_hidden()
        print(f"Modules {query} {lang} {width}: {shown or 'hidden'}")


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
    expect(page.locator('[data-tab="run"]')).to_have_attribute("aria-pressed", "true")
    tab(page, "reasons")
    publish_button = control(page, "publish")
    expect(publish_button).to_be_disabled()
    expect(control(page, "notify")).to_be_disabled()
    expect(page.locator('[data-step="map"]')).to_contain_text("9/11")
    assert not page.evaluate("demo.count('invite')")
    access(page, lang, width)
    tab(page, "reasons")
    expect(page.locator('[data-step="map"]')).to_have_attribute("data-state", "done")
    expect(publish_button).to_be_enabled()
    publish_button.click()
    first = row(page, "C001")
    expect(first).to_be_visible()
    expect(control(page, "notify")).to_be_enabled()
    assert page.evaluate("demo.count('invite')") == 1
    expect(page.locator(".reasons tbody tr").first).to_contain_text("C001")
    # FD-12: quản lý (Trưởng nhóm Sales mẫu, không có khách) được ghi team = 4 Sales có sẵn + Em Phan vừa gán ở Phân quyền
    lead = page.evaluate("demo.current().sales['salesleader@example.test']")
    assert lead["salesmen"] == [] and lead["team"] == ["An Nguyen", "Binh Tran", "Chi Le", "Dung Ho", "Em Phan"], lead

    notify(page, lang, width)
    # FD-12: đổi Quản lý sau khi mở → bước ② nhắc Mở lại, chưa Mở lại thì chưa gửi được; Mở lại thì team cập nhật
    tab(page, "people")
    page.locator('#pane-people [data-clear="demo5@example.test"]').click()
    page.locator('#pane-people [data-act="save"]').click()
    expect(page.locator(".people-status")).to_contain_text("Đã lưu" if lang == "vi" else "saved")
    tab(page, "reasons")
    expect(page.locator("[data-publish-changed]")).to_contain_text("Phân quyền đã đổi" if lang == "vi" else "Access changed")
    expect(control(page, "notify")).to_be_disabled()
    control(page, "publish").click()
    expect(page.locator("[data-publish-changed]")).to_have_count(0)
    expect(control(page, "notify")).to_be_enabled()
    assert page.evaluate("demo.current().sales['salesleader@example.test'].team") == ["An Nguyen", "Binh Tran", "Chi Le", "Dung Ho"]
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
    page.locator(".reason-empty button").click()
    expect(page.locator(".filter-count")).to_have_text("60/60")
    page.locator('[data-reason="need"]').click()
    check(page, f"FIN {lang} {width}", desktop=width > 760)
    shell = page.locator(".reasons-scroll")
    if width > 760:
        shell.evaluate("(el) => el.scrollTop = 1000")
        assert shell.evaluate("(el) => el.scrollTop") > 0
        assert page.evaluate("Math.abs(document.querySelector('.reasons th').getBoundingClientRect().top - document.querySelector('.reasons-scroll').getBoundingClientRect().top) < 2")
        shell.evaluate("(el) => el.scrollTop = 0")

    board(page, lang, width)

    tab(page, "run")
    expect(page.locator(".run-card")).to_have_count(4)
    expect(page.locator("#pane-run button.next")).to_have_count(1)
    page.locator("#run").click()
    expect(page.locator("#outcome")).to_contain_text("2026_W49_Credit_Report_Demo.xlsx")
    expect(page.locator("#steps .done")).to_have_count(5)
    page.locator("#rerun").click()
    expect(page.locator("#outcome")).to_contain_text("2026_W49_Credit_Report_Demo.xlsx")
    if lang == "vi" and width == 1280:
        tab(page, "reasons")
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
    expect(page.locator("#tabs [data-tab]:visible")).to_have_count(2)
    expect(page.locator('[data-tab="overview"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator(".so-body .tile")).to_have_count(4)
    expect(page.locator(".so-body")).not_to_contain_text("C003")
    expect(page.locator(".so-body")).to_contain_text("C034")
    if width > 760:
        fits(page, f"Sales overview {lang} {width}")
    check(page, f"Sales overview {lang} {width}")
    if (width, lang) in ((375, "vi"), (1280, "en")):
        shot(page, "FD-07", "01_sales-vi" if lang == "vi" else "02_sales-en")
    page.locator('.so-body [data-action="reasons"]').click()
    expect(page.locator('[data-tab="reasons"]')).to_have_attribute("aria-pressed", "true")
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
    assert page.evaluate("demo.historyLength()") == 2
    page.locator('[data-act="reload"]').click()
    expect(page.locator("#reasons-title")).to_contain_text("W50")
    expect(a.locator("textarea")).to_be_editable()
    expect(a.locator("textarea")).not_to_have_value("Thử tài khoản thiếu quyền")


def lead(page, lang, width):
    """FD-12: quản lý thấy khách của mình và team, chia theo Sales, ghi được lý do cho khách của team; không thấy khách ngoài team."""
    open_demo(page, "role=lead")
    language(page, lang)
    expect(page.locator("#role")).to_have_text("Quản lý" if lang == "vi" else "Manager")
    expect(page.locator(".so-body h2")).to_have_text("Khách của bạn và team" if lang == "vi" else "Your and your team's customers")
    expect(page.locator(".so-team")).to_contain_text("An Nguyen, Binh Tran, Chi Le, Dung Ho")
    expect(page.locator(".so-body .tile")).to_have_count(4)
    if width > 760:
        fits(page, f"Lead overview {lang} {width}")
    check(page, f"Lead overview {lang} {width}")
    if width == 1280 and lang == "vi":
        shot(page, "FD-12", "01_quan-ly-tong-quan-vi")
    tab(page, "reasons")
    page.locator('[data-reason="all"]').click()   # cả khách đã có lý do, để "không thấy" là do phân quyền chứ không do bộ lọc
    team_row = row(page, "C005")             # Binh Tran, trong team
    expect(team_row).to_be_visible()
    expect(team_row.locator(".customer-meta")).to_contain_text("Binh Tran")
    expect(row(page, "C003").locator(".customer-meta")).to_contain_text("Admin · Binh Tran")   # khách chung với người ngoài team vẫn thấy
    expect(row(page, "C008")).to_have_count(0)   # Em Phan, ngoài team
    expect(row(page, "C009")).to_have_count(0)   # Giang Lu, ngoài team
    groups = page.locator(".sales-list" if width >= 1100 else ".sales-options")
    if width >= 1100:
        expect(page.locator(".by-sales")).to_be_visible()
    else:
        expect(page.locator(".sales-select")).to_be_visible()
    for name in ("An Nguyen", "Binh Tran", "Chi Le", "Dung Ho"):
        expect(groups.locator(f'[data-sales{"" if width >= 1100 else "-option"}="{name}"]')).to_have_count(1)
    expect(groups.locator('[data-sales="Em Phan"], [data-sales-option="Em Phan"]')).to_have_count(0)
    if width >= 1100:
        expect(groups.locator('[data-sales="Binh Tran"] .num')).to_have_text(re.compile(r"^\d+/\d+$"))   # số đã ghi / quá hạn như vai FIN
    page.locator('[data-reason="need"]').click()
    check(page, f"Lead {lang} {width}", desktop=width > 760)
    team_row.locator("textarea").fill("Quản lý ghi thay Binh")
    team_row.locator("button").click()
    expect(team_row.locator(".chip.good")).to_be_visible()
    assert page.evaluate("demo.historyLength()") == 1
    if width == 1280 and lang == "vi":
        shot(page, "FD-12", "02_quan-ly-ghi-ly-do-vi")


def states(page, lang):
    open_demo(page, "role=sales&tab=reasons&slow")
    expect(page.locator(".reason-empty .loader")).to_be_visible()
    expect(page.locator(".reason-empty .loader i")).to_have_count(4)
    expect(row(page, "C001")).to_be_visible()
    open_demo(page, "role=sales&tab=reasons&complete")
    language(page, lang)
    expect(page.locator(".empty-copy")).to_contain_text("Đã đủ lý do" if lang == "vi" else "All reasons entered")
    open_demo(page, "role=sales&unpublished")
    language(page, lang)
    expect(page.locator("#pane-overview .ov-state")).to_contain_text("Chưa có tuần nào mở" if lang == "vi" else "No week is open")
    open_demo(page, "role=sales&tab=reasons&empty")
    expect(page.locator(".empty-copy")).to_contain_text("Không có khách" if lang == "vi" else "no customers")
    open_demo(page, "role=sales&tab=reasons")
    expect(row(page, "C001")).to_be_visible()
    row(page, "C001").locator("textarea").fill("Thử dòng biến mất")
    page.evaluate("demo.remove('C001')")
    row(page, "C001").locator("button").click()
    expect(row(page, "C001").locator(".inline-feedback")).to_contain_text("Không còn khách" if lang == "vi" else "no longer in the report")
    for role in ("sales", "fin"):
        open_demo(page, f"role={role}&tab=reasons&published&fatal")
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
    open_demo(page, "role=fin&tab=reasons&prepared&published")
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
                lead(page, lang, width)
                modules(page, lang, width)
                assert outside == [], outside
                assert errors == [], errors
                page.close()
            page = browser.new_page(viewport={"width": 375, "height": 812})
            states(page, lang)
            page.close()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        motion(page)
        page.close()
        print("PASS: FIN 6 flows (access, preview, mail, test send, overview) · Sales 6 flows · Manager 6 flows · empty, complete, missing and fatal in both languages")


if __name__ == "__main__":
    main()
