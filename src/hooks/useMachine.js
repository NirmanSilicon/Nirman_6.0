import {useEffect,useRef,useState} from 'react'
// Simulated telemetry. Replace with WebSocket/FastAPI stream.
export default function useMachine(){
 const target=useRef({temp:150,pressure:6.2,vib:2.1}),[m,setM]=useState({...target.current}),[hist,setHist]=useState([])
 useEffect(()=>{const t=setInterval(()=>{setM(p=>{const n={};for(const k in p)n[k]=+(p[k]+(target.current[k]-p[k])*0.35+(Math.random()-0.5)*(k==='temp'?1.2:0.15)).toFixed(2)
  setHist(h=>[...h.slice(-29),{t:new Date().toLocaleTimeString('en-GB'),...n}]);return n})},1500);return()=>clearInterval(t)},[])
 const adjust=(k,d)=>{target.current[k]=Math.max(0,+(target.current[k]+d).toFixed(2))}
 const reset=()=>{target.current.temp=150}
 return{m,hist,adjust,reset,target}}
