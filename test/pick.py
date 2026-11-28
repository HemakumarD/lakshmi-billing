import asyncio
from playwright.async_api import async_playwright
JSPDF = open('/home/claude/billing-app/test/node_modules/jspdf/dist/jspdf.umd.min.js','rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        pg = await b.new_page(viewport={'width':1280,'height':900})
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        async def route(r):
            u = r.request.url
            if 'jspdf' in u: await r.fulfill(body=JSPDF, content_type='application/javascript')
            elif u.startswith('file:'): await r.continue_()
            else: await r.abort()
        await pg.route('**/*', route)
        await pg.goto('file:///home/claude/billing-app/index.html')
        print('options:', await pg.evaluate("[...document.querySelectorAll('#it-pick-0 option')].map(o=>o.textContent)"))
        async def vals(i): return await pg.evaluate(f"['desc','hsn','qty','rate','gst'].map(k=>document.getElementById('it-'+k+'-{i}').value)")
        await pg.select_option('#it-pick-0', label='Mineral Gypsum In Jumbo Bag'); print('picked 0:', await vals(0))
        await pg.fill('#it-qty-0', '20')
        await pg.click('#btnSave'); await pg.wait_for_timeout(200)
        print('errors box:', (await pg.inner_text('#errors')).strip(), '| state:', await pg.inner_text('#billState'))
        await pg.fill('#it-gst-0', '5')
        for i, name in enumerate(['Lime Stone Powder CaCO3 300 Mesh In Jumbo Bag','Quartz Silica Powder 300 Mesh B-Grade In Bulker','Micro Silica Powder 400 Mesh','Bauxite Powder 300 Mesh'], start=1):
            await pg.click('#addItem'); await pg.select_option(f'#it-pick-{i}', label=name); await pg.fill(f'#it-qty-{i}', '10'); print(f'picked {i}:', await vals(i))
        await pg.click('#addItem'); await pg.fill('#it-desc-5', 'fine fly ash in nellore'); await pg.dispatch_event('#it-desc-5', 'change'); print('typed 5:', await vals(5))
        await pg.fill('#it-gst-5', '5'); await pg.fill('#it-qty-5', '30')
        await pg.click('#btnSave'); await pg.wait_for_timeout(300)
        print('state:', await pg.inner_text('#billState'), '| totals:', (await pg.inner_text('#totals')).replace('\n',' '))
        await pg.screenshot(path='/home/claude/billing-app/test/pick.png', full_page=True)
        print('console errors:', errs)
        await b.close()
asyncio.run(main())
