import {handleTtsRequest} from '../../../tools/tts-route.mjs';

export const runtime='nodejs';
export const maxDuration=60;

export async function POST(request:Request){
 return handleTtsRequest(request);
}
