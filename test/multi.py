import asyncio
from playwright.async_api import async_playwright
JSPDF = open('/home/claude/billing-app/test/node_modules/jspdf/dist/jspdf.umd.min.js','rb').read()
T='/home/claude/billing-app/test/'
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
        async def val(i): return await pg.input_value(i)
        async def toast(): return (await pg.inner_text('#toast')).strip()
        print('suppliers:', await pg.evaluate("[...document.querySelectorAll('#f-agency option')].map(o=>o.textContent)"))
        print('lakshmi no:', await val('#f-no'), '| buyer:', await val('#b-name'))
        await pg.select_option('#f-agency', 'garuda'); await pg.wait_for_timeout(250)
        print('garuda no:', await val('#f-no'), '| buyer:', await val('#b-name'), '| brand:', await pg.inner_text('#brandName'))
        await pg.select_option('#it-pick-0', label='Bauxite Powder 300 Mesh'); await pg.fill('#it-qty-0', '12'); await pg.wait_for_timeout(250)
        await pg.locator('#paper').screenshot(path=T+'paper-garuda.png')
        await pg.select_option('#f-agency', 'apr'); await pg.wait_for_timeout(250)
        print('apr no:', await val('#f-no'), '| buyer:', await val('#b-name'), '| gstin:', await val('#b-gstin'))
        print('rate readonly:', await pg.evaluate("document.getElementById('it-rate-0').readOnly"), '| rate:', await val('#it-rate-0'))
        await pg.click('#btnSave'); await pg.wait_for_timeout(250)
        print('saved apr:', await pg.inner_text('#billState'), '| supplier locked:', await pg.evaluate("document.getElementById('f-agency').disabled"))
        await pg.locator('#paper').screenshot(path=T+'paper-apr.png')
        await pg.click('#btnNew'); await pg.wait_for_timeout(250)
        print('next apr no:', await val('#f-no'))
        await pg.select_option('#f-agency', 'lakshmi'); await pg.wait_for_timeout(250)
        print('back to lakshmi no:', await val('#f-no'), '| buyer:', await val('#b-name'))
        # settings: password and rates
        await pg.click('#tab-biz')
        await pg.fill('#pw-new', 'abcd'); await pg.fill('#pw-new2', 'abce'); await pg.click('#pwSet'); print('mismatch ->', await toast())
        await pg.fill('#pw-new', 'rate@123'); await pg.fill('#pw-new2', 'rate@123'); await pg.click('#pwSet'); await pg.wait_for_selector('#gSave'); print('set ->', await toast())
        await pg.fill('#g-rate-1', '4700'); await pg.fill('#g-gst-0', '5'); await pg.click('#gSave'); await pg.wait_for_timeout(200); print('save ->', await toast())
        await pg.click('#gLock'); await pg.wait_for_selector('#pwUnlock')
        await pg.fill('#pw-cur', 'wrong'); await pg.click('#pwUnlock'); await pg.wait_for_timeout(200); print('wrong pw ->', await toast(), '| editor open:', await pg.locator('#gSave').count())
        await pg.fill('#pw-cur', 'rate@123'); await pg.click('#pwUnlock'); await pg.wait_for_selector('#gSave'); print('right pw -> editor open:', await pg.locator('#gSave').count())
        await pg.fill('#g-rate-5', '9800'); await pg.click('#gSave'); await pg.wait_for_timeout(200); await pg.click('#gLock')
        print('log:', (await pg.inner_text('#rateLog')).replace('\n', ' | '))
        await pg.screenshot(path=T+'settings.png', full_page=True)
        # supplier details switch
        await pg.select_option('#z-agency', 'garuda'); print('garuda settings:', await val('#z-name'), await val('#z-email'), await val('#z-cell'), await val('#z-gstin'), await val('#z-startNo'))
        await pg.select_option('#z-agency', 'apr'); print('apr settings:', await val('#z-name'), '|', await val('#z-tagline'), await val('#z-email'), await val('#z-cell'), await val('#z-gstin'), await val('#z-startNo'))
        # invoice uses the new rate
        await pg.click('#tab-bill'); await pg.select_option('#it-pick-0', label='Lime Stone Powder CaCO3 300 Mesh In Jumbo Bag'); await pg.fill('#it-qty-0', '10'); await pg.wait_for_timeout(250)
        print('lime stone rate now:', await val('#it-rate-0'), '| totals:', (await pg.inner_text('#totals')).replace('\n',' '))
        await pg.click('#btnSave'); await pg.wait_for_timeout(250)
        await pg.locator('#paper').screenshot(path=T+'paper-lakshmi.png')
        await pg.click('#tab-saved'); print('saved list:', (await pg.inner_text('#savedList')).replace('\n',' | '))
        # reload: data persists, password still needed
        await pg.reload(); await pg.wait_for_timeout(400); await pg.click('#tab-biz')
        print('after reload: unlock asked:', await pg.locator('#pwUnlock').count(), '| lime rate in list:', await pg.evaluate("document.querySelectorAll('.gtable tbody tr')[1].children[2].textContent"))
        print('console errors:', errs)
        await b.close()
asyncio.run(main())
