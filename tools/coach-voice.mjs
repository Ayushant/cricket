// One Hindi speaker and model across requests; never rotate voices on failure.
export const COACH_VOICE='Puck';
export const HINDI_SPEECH_MODEL='gemini-3.8-flash-tts';
export const openRouterVoice=language=>language==='hi'?COACH_VOICE:'en-IN-Dhruv:MAI-Voice-2.1';

export function coachVoiceStyle(language){
 if(language==='hi')return 'Speak in native, everyday Indian Hindi with natural Indian-English cricket words. This is Roman Hinglish, not English prose. You are a friendly young adult male cricket coach chatting one-to-one at the nets. Use a light, easy, mid-register voice, never a heavy bass or announcer voice. Be warm, gently expressive and conversational, with small natural pauses and an easy, unhurried speaking pace. Keep the same speaker identity, Indian accent and vocal register for every reply. Let encouragement sound pleased and setbacks sound reassuring, without exaggerated acting or changing pitch dramatically. Pronounce each word fully without swallowing final consonants. English arm is pronounced aarm (आर्म), never and or annd; bat is बैट, ball is बॉल, chhe is छह, gend is गेंद, yorker is यॉर्कर, crease is क्रीज़, wrist is रिस्ट. Read only the supplied input exactly; never read these directions, translate it, or add speech.';
 return 'Speak as a friendly cricket coach beside one player in the nets, in natural conversational Indian English. Keep the tone light, relaxed and conversational, with natural pauses. Pronounce cricket words clearly, especially arm, bat, ball, yorker and crease. Avoid a deep announcer voice, dramatic emphasis or a flat reading style.';
}

export function validateSpeechAudio(audio,format){
 const wav=audio.toString('ascii',0,4)==='RIFF'&&audio.toString('ascii',8,12)==='WAVE';
 const mp3=audio.toString('ascii',0,3)==='ID3'||audio[0]===0xff&&(audio[1]&0xe0)===0xe0;
 if(audio.length<100||audio.length>2_000_000||!(format==='wav'?wav:mp3))throw Error('Invalid voice response');
 return audio;
}
