import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';

function App(){
 const [aiReady,setAiReady]=useState(false);
 const [authReady,setAuthReady]=useState(false);
 useEffect(()=>{
  fetch('/api/config').then(response=>response.json()).then(config=>{setAiReady(!!config.aiEnabled);setAuthReady(!!config.authEnabled)}).catch(()=>{});
  import('../public/app.js');
 },[]);
 return <><div id="app"/><div className="connection-label" role="status">{aiReady?(authReady?'Sign in for AI coach':'AI coach ready'):'Local demo coach'}</div></>;
}

createRoot(document.getElementById('root')).render(<App/>);
