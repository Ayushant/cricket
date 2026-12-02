import assert from 'node:assert/strict';
import {test} from 'node:test';
import {premiumWelcome} from '../public/premium-welcome.js';

test('email sign-in stays reachable when Google is disabled',()=>{
 const html=premiumWelcome({googleReady:false,emailReady:true,loading:false,signed:false,legal:''});
 assert.match(html,/data-act="signin">Sign in with email/);
 assert.match(html,/data-act="google-unavailable" disabled/);
 assert.match(html,/Play as Guest/);
});

test('a signed-in player can resume without being asked to sign in again',()=>{
 const html=premiumWelcome({googleReady:true,emailReady:true,loading:false,signed:true,legal:''});
 assert.match(html,/data-act="welcome-resume"/);
 assert.match(html,/Continue coaching/);
 assert.doesNotMatch(html,/Continue with Google|Sign in with email/);
});

test('the Google button waits for configuration to load',()=>{
 const html=premiumWelcome({googleReady:false,loading:true,signed:false,legal:''});
 assert.match(html,/disabled aria-busy="true"/);
});
