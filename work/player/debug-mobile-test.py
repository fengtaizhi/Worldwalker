from pathlib import Path
p=Path('work/player/test-mobile.cjs');s=p.read_text(encoding='utf-8-sig');s=s.replace("p.on('pageerror',e=>errors.push(e.message));", "p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('crash',()=>console.log('PAGE CRASH'));p.on('framenavigated',f=>console.log('NAV',f.url().slice(0,50)));")
s=s.replace("await cdp.send('Input.dispatchTouchEvent',{type:'touchStart'", "console.log('DRAG',src,dst,await w.evaluate(()=>({step:tutorial.step,open:document.body.className})));await p.screenshot({path:'work/player/mobile-before-drag.png'});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart'")
p.write_text(s,encoding='utf-8')
