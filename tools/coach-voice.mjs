// Keep the voice and direction consistent across both TTS providers.
export const COACH_VOICE='Puck';
export const openRouterVoice=language=>language==='hi'?'hi-IN-Grant:MAI-Voice-2.1':'en-IN-Dhruv:MAI-Voice-2.1';

export function coachVoiceStyle(language){
 const locale=language==='hi'?'natural conversational Hinglish':'natural conversational Indian English';
 return `Speak as a friendly cricket coach beside one player in the nets, in ${locale}. Keep the tone light, relaxed and conversational, with natural pauses. Pronounce cricket words clearly, especially bat, ball, yorker and crease. Avoid a deep announcer voice, dramatic emphasis or a flat reading style.`;
}
