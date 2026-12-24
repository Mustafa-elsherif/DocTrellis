"""Run the local static demo at phone and desktop viewport sizes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import os
import shutil
from playwright.sync_api import sync_playwright


def exercise(page, width):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.set_default_timeout(8000)
    page.goto(f'http://127.0.0.1:{http.server_port}/', wait_until='networkidle')
    assert page.locator("html").get_attribute("lang") == "en"
    assert page.locator("#lang").count() == 0
    assert page.locator(".field img").evaluate("x=>x.naturalWidth>0")
    assert not errors, errors
    assert page.evaluate('document.documentElement.scrollWidth') <= width
    assert 'access.md' in page.inner_text('#results')
    assert page.locator('html').get_attribute('dir')=='ltr'
    page.set_input_files('#upload',{'name':'test.md','mimeType':'text/markdown','buffer':'# Community\nبحث تجريبي <script>alert(1)</script>'.encode()})
    page.wait_for_selector('#source:has-text("1 searchable")')
    page.fill('#q','بحث تجريبي')
    page.click('#go')
    assert 'test.md' in page.inner_text('#results') and not page.locator('#results script').count()
    page.fill('#q','volcanoes');page.click('#go')
    assert not page.locator('article').count()
    assert not errors, errors


if __name__ == '__main__':
    host = partial(SimpleHTTPRequestHandler, directory='web')
    with ThreadingHTTPServer(('127.0.0.1', 0), host) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv('CHROME_BIN') or shutil.which('google-chrome'))
                for width, height in [(390, 844), (1366, 900)]:
                    page = browser.new_page(viewport={'width': width, 'height': height})
                    exercise(page, width)
                    page.close()
                    print(f'Passed {width} × {height}')
                browser.close()
        finally:
            http.shutdown()
