from pathlib import Path
p=Path('work/player/test-mobile.cjs');s=p.read_text(encoding='utf-8-sig');s=s.replace("for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/12,y:y+(ty-y)*i/12}]});", "for(let i=1;i<=4;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-8*i}]});for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/12,y:y-32+(ty-y+32)*i/12}]});")
p.write_text(s,encoding='utf-8')
