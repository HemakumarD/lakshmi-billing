import asyncio
from playwright.async_api import async_playwright
JSPDF = open('/home/claude/billing-app/test/node_modules/jspdf/dist/jspdf.umd.min.js','rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':900})
        pg.on('console', lambda m: print('console', m.type, m.text))
        pg.on('pageerror', lambda e: print('pageerror', e))
        async def route(r):
            u = r.request.url
            if 'jspdf' in u: await r.fulfill(body=JSPDF, content_type='application/javascript')
            elif u.startswith('file:'): await r.continue_()
            else: await r.abort()
        await pg.route('**/*', route)
        await pg.goto('file:///home/claude/billing-app/index.html')
        await pg.wait_for_timeout(500)
        print(await pg.evaluate("document.querySelectorAll('#items .item').length"), await pg.evaluate("typeof InvoiceEngine"), await pg.evaluate("!!window.jspdf"))
        await pg.click('#addItem'); await pg.wait_for_timeout(300)
        print(await pg.evaluate("[...document.querySelectorAll('#items input')].map(i=>i.id).join(',')"))
        await b.close()
asyncio.run(main())
