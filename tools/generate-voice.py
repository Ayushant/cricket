"""Regenerate prerecorded, non-cloned synthetic coach audio. No live provider needed.
Optional deps: kokoro-onnx, numpy, ffmpeg, Node.js. Supply Kokoro weights.
"""
import argparse, json, subprocess, tempfile, os, re
from pathlib import Path
os.environ.setdefault('OMP_NUM_THREADS','2')
from kokoro_onnx import Kokoro
from phonemizer.backend import EspeakBackend
import wave
import numpy as np
p=argparse.ArgumentParser()
p.add_argument('model'); p.add_argument('voices'); p.add_argument('--only')
a=p.parse_args()
root=Path(__file__).resolve().parent.parent
src=(root/'public/coach-data.js').as_uri()
rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',f"import {{lessons}} from '{src}'; console.log(JSON.stringify(lessons));"]))
# The second string is a speech-only Hindi rendering. UI always stays Roman Hinglish.
spoken={
'opening':'चलो, आज एक चीज़ ठीक करते हैं, दस नहीं। सबसे पहले किस चीज़ पर काम करें?',
'returning':'फिर से मिलकर अच्छा लगा। पिछली प्रैक्टिस से क्या बदला? ड्रिल करते वक्त क्या बेहतर लगा?',
'plan':'पहले पाँच मिनट आराम से खेलो। फिर एक शॉट की प्रैक्टिस करो। आखिर में प्रेशर राउंड रखो। किस शॉट पर सबसे ज़्यादा दिक्कत होती है?',
'match':'पहले पेस समझो, फिर अटैक करो। पहली दो बॉल ध्यान से देखो, फिर आसान सिंगल लो। ओपनिंग करोगे या बाद में आओगे?',
'tennis':'हल्का पैर रखो, और स्विंग से पहले सिर स्टेबल रखो। आधी स्पीड से शुरू करो। फुल बॉल पर बैलेंस जाता है या शॉर्ट बॉल पर?',
'leather':'बॉल को थोड़ा पास आने दो। बैट को शरीर के करीब रखो, दूर जाकर मत खेलो। एज फ्रंट फुट पर लगता है या बैक फुट पर?',
'bowler':'क्रीज़ के जस्ट आगे एक छोटा टॉवल रखो। आराम से बॉल करो, जब तक दो बार लगातार टारगेट हिट ना हो। तुम्हारी यॉर्कर शॉर्ट पड़ती है या फुल टॉस बन जाती है?',
'full':'फुल बॉल पर बड़ा स्टेप तुम्हें फँसा सकता है। छोटा स्टेप लो और बैट सीधा लाओ। धीरे ट्राय करने पर आसान लगता है?',
'short':'लेंथ जल्दी पकड़ो और पहले बॉल छोड़ना या सॉफ्ट ब्लॉक ट्राय करो। हर शॉर्ट बॉल को पुल करना ज़रूरी नहीं। क्या लेंथ टाइम पर समझ आती है?',
'specify':'टेक्नीक बदलने से पहले बॉल टाइप बताओ। टेनिस बॉल और लेदर बॉल के नेट्स अलग होते हैं। आज कौन सी बॉल है?',
'pressure':'गलती के बाद नज़र हटाओ, एक साँस लो, और अगली बॉल के लिए एक काम चुनो। यही रीसेट है। प्रेशर में शॉट जल्दी लेते हो या रुक जाते हो?',
'fitness':'धीरे शुरू करो। वॉक, जॉइंट्स मूव करो, फिर बॉलिंग या स्प्रिंट से पहले पेस बढ़ाओ। दर्द हो तो रुक जाओ। नेट्स के लिए तैयार हो या मैच के लिए?',
'field':'बॉल उठाने से पहले पैर उसके पीछे लाओ। पूरी ताकत से थ्रो करने की जगह एक छोटा टारगेट चुनो। पिकअप में दिक्कत है या थ्रो में?',
'gear':'फिट और बॉल फॉर्मेट के हिसाब से इक्विपमेंट चुनो। लेदर बॉल नेट्स से पहले कोच से प्रोटेक्टिव किट चेक कराओ। कौन सी चीज़ चुन रहे हो?',
'injury':'चोट लगी है तो खेलना बंद करो और पैरेंट, कोच या डॉक्टर को बताओ। जब खेलने की परमिशन मिले, मैं प्रैक्टिस प्लान में मदद करूँगा। क्या कोई कोच या बड़ा साथ है?',
'redirect':'मैं क्रिकेट की टेक्नीक, टैक्टिक्स और प्रैक्टिस में मदद करता हूँ। चलो नेट्स पर वापस आते हैं। बैटिंग में मदद चाहिए या बॉलिंग में?',
'clarify':'बदलने से पहले दिक्कत पकड़ते हैं। पिछले ओवर का एक मोमेंट बताओ जो प्लान के हिसाब से नहीं हुआ। बैटिंग, बॉलिंग या फील्डिंग में दिक्कत थी?'
}
k=Kokoro(a.model,a.voices)
ind='en-in' if 'en-in' in EspeakBackend.supported_languages() else 'en-gb'
for key,row in rows.items():
 if a.only and key!=a.only:continue
 for lc in ('en','hi'):
  locale=ind if lc=='en' else 'hi'
  message=row['en'] if lc=='en' else spoken[key]
  voice='hm_omega'
  chunks=[]
  for i,clause in enumerate(re.split(r'(?<=[.!?।])\s+',message)):
   if not clause.strip():continue
   wav,sr=k.create(clause.replace('।','.'),voice=voice,speed=(1.01,.978,.947)[min(i,2)],lang=locale)
   chunks.extend([wav,np.zeros(int(sr*(.26 if i==0 else .35)),dtype=np.float32)])
  with tempfile.TemporaryDirectory() as t:
   src=Path(t)/'voice.wav'
   with wave.open(str(src),"wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(np.concatenate([np.zeros(int(sr*.08)),*chunks]),-1,1)*32767).astype("<i2").tobytes())
   out=root/'public'/'voice'/f'{lc}-{key}.mp3'
   subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-i',str(src),'-af','highpass=f=75,loudnorm=I=-17:TP=-1.5:LRA=7','-ar','24000','-ac','1','-b:a','48k',str(out)],check=True)
  print(lc,key,out.stat().st_size,locale,flush=True)
