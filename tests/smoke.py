from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.evaluate('''window.webkit={messageHandlers:{jijiRun:{postMessage:async cmd=>{
        if(cmd.includes('__JIJI_ECO__'))return 'null\\n__JIJI_ECO__\\n0';
        if(cmd.includes('calendar-days.json'))return JSON.stringify({status:'ok',days:{}});
        if(cmd.includes('calendar-today.json')||cmd.includes('calendar-next.json'))return JSON.stringify({status:'ok',events:[]});
        if(cmd.includes('reminders-today.json'))return JSON.stringify({status:'ok',items:[]});
        if(cmd.includes('preferences.json'))return 'null';
        if(cmd.includes('layout-'))return 'null';
        if(cmd.includes('tasks.json'))return '[]';
        return 'null';
    }}}};''')
    page.add_style_tag(path=str(p/'Web/widgets.css'))
    for f in ('react.js','react-dom.js','widgets.js'):page.add_script_tag(path=str(p/'Web'/f))
    page.wait_for_timeout(1800)
    assert page.locator('.widget-host').count()==11, errors
    assert page.locator('.jiji-movable').count()==11, errors
    assert page.locator('.launcher').count()==1
    assert not errors,errors
    assert '위젯 오류:' not in page.locator('body').inner_text()
    page.locator('.launcher').click();page.wait_for_timeout(200)
    assert '나만의 작업실' in page.locator('body').inner_text()
    page.screenshot(path='/tmp/jiji-native-preview.png')
    print('11 modules, 11 movable cards, settings open, no JS runtime errors')
    browser.close()
