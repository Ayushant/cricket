// Keep the voice and direction consistent across both TTS providers.
export const COACH_VOICE='Puck';
export const openRouterVoice=language=>`${language==='hi'?'hi-IN':'en-IN'}-Dhruv:MAI-Voice-2.1`;

export function coachVoiceStyle(language){
 const locale=language==='hi'?'natural conversational Hinglish':'natural conversational Indian English';
 return `Speak as a friendly adult cricket coach beside one player in the nets, in ${locale}. Sound engaged and spontaneous: vary the emphasis, pause briefly between ideas, and ask the final question with real curiosity. Keep cricket words clear. Avoid a flat reading voice or announcer delivery.`;
}
