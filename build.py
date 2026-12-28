import json,re,sys
D='/home/claude/boku-ai2/'
ENG=['a1_core','a2_data','a3_ai','a4_media','a5_conn','a6_tools','a7_files','a8_qr','b2_render','b2b_ask_plan','b2c_voice_log','b8_conn','b10_shim']
js='\n'.join(open(D+'src/engine/'+f+'.js').read() for f in ENG)
import time
rig=open(D+'src/rig.js').read().replace('__BUILD__',str(int(time.time()))); app=open(D+'src/app.js').read()
sh=open(D+'src/shell.html').read()
css=open(D+'src/base.css').read()+'\n'+open(D+'src/muse.css').read()
icons=open(D+'src/icons.js').read()
body=rig+'\n'+js+'\n'+app
out=sh.replace('/*CSS*/',css).replace('/*ICONS*/',icons).replace('/*APP*/',body)
open(D+'index.html','w').write(out)
used=set(re.findall(r"ic\('([a-z0-9-]+)'",body))
ics=set(re.findall(r"['\"]?([a-z0-9-]+)['\"]?\s*:\s*['\"]<",icons))|set(re.findall(r"\n\s*['\"]?([a-z0-9-]+)['\"]?\s*:\s*[`'\"]",icons))
print('bytes',len(out.encode()),'missing icons',sorted(used-ics)[:40])
open('/tmp/bundle.js','w').write(body)
