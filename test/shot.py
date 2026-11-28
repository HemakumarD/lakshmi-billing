import asyncio
from playwright.async_api import async_playwright
JSPDF = open('/home/claude/billing-app/test/node_modules/jspdf/dist/jspdf.umd.min.js','rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        async def route(r):
            u = r.request.url
            if 'jspdf' in u: await r.fulfill(body=JSPDF, content_type='application/javascript')
            elif u.startswith('file:'): await r.continue_()
            else: await r.abort()
        for name, vp in (('desk', {'width':1280,'height':900}), ('phone', {'width':390,'height':800})):
            pg = await b.new_page(viewport=vp)
            pg.on('console', lambda m: errs.append(name+': '+m.text) if m.type=='error' else None)
            pg.on('pageerror', lambda e: errs.append(name+' pageerror: '+str(e)))
            await pg.route('**/*', route)
            await pg.goto('file:///home/claude/billing-app/index.html')
            await pg.fill('#f-dc', '5107'); await pg.fill('#f-vehicle', 'tn23bq3193'); await pg.fill('#f-po', 'AKM/PUR/2388/26-27')
            await pg.fill('#it-desc-0', 'ACRYLIC PUTTY PASTE 25KG BAG'); await pg.dispatch_event('#it-desc-0', 'change')
            await pg.fill('#it-qty-0', '120')
            await pg.click('#addItem'); await pg.fill('#it-desc-1', 'FLY ASH'); await pg.fill('#it-hsn-1', '26219000'); await pg.fill('#it-qty-1', '31.275'); await pg.fill('#it-rate-1', '412.35'); await pg.fill('#it-gst-1', '5')
            await pg.wait_for_timeout(400)
            await pg.click('#btnSave'); await pg.wait_for_timeout(300)
            print(name, 'state:', await pg.inner_text('#billState'), '| totals:', (await pg.inner_text('#totals')).replace('\n',' '), '| saved:', await pg.inner_text('#savedCount'))
            await pg.screenshot(path=f'/home/claude/billing-app/test/{name}.png', full_page=True)
            await pg.close()
        print('errors:', errs)
        await b.close()
asyncio.run(main())
