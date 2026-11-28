// ALL DATA HERE IS SIMULATED. Not produced by any ML model.
export const AUTH_MAX_TEMP=180
export const ALL_PERMS=['read:camera','read:ml_result','write:inspection_verdict','read:sensors','write:maintenance_ticket','write:line_speed','read:config','write:setpoint']
export const AGENTS=[
{id:'AG-101',name:'Quality Inspection Agent',role:'Visual QA',perms:['read:camera','read:ml_result','write:inspection_verdict'],status:'active',last:'2 min ago',risk:'Low'},
{id:'AG-102',name:'Predictive Maintenance Agent',role:'Maintenance Planner',perms:['read:sensors','write:maintenance_ticket'],status:'active',last:'5 min ago',risk:'Low'},
{id:'AG-103',name:'Production Control Agent',role:'Line Scheduler',perms:['read:sensors','write:line_speed'],status:'active',last:'1 min ago',risk:'Medium'},
{id:'AG-104',name:'Machine Configuration Agent',role:'Setpoint Manager',perms:['read:config','write:setpoint'],status:'active',last:'9 min ago',risk:'High'}]
export const MACHINES=[
{id:'M-01',name:'CNC Lathe Alpha',temp:148,pressure:6.2,vib:2.1,status:'Running'},
{id:'M-02',name:'Hydraulic Press Beta',temp:121,pressure:9.8,vib:3.4,status:'Running'},
{id:'M-03',name:'Screw Forming Line',temp:96,pressure:5.1,vib:1.7,status:'Running'},
{id:'M-04',name:'Injection Mould Delta',temp:172,pressure:7.4,vib:4.9,status:'Warning'},
{id:'M-05',name:'Conveyor Controller',temp:58,pressure:0,vib:0.9,status:'Idle'}]
export const KINDS=['Unauthorized Actions','Product Inspection Manipulation','Sensor Anomalies','Suspicious Agent Activities']
export const CATS=['Agent Manipulation','Machine Configuration','Sensor Manipulation']
export const SCENARIOS=[
{category:CATS[0],kind:KINDS[1],severity:'High',type:'Inspection override',action:'Mark damaged screw as defect-free',machine:'M-03',decision:'BLOCKED',why:'Agent verdict contradicts the original defect classification and the agent lacks override rights.'},
{category:CATS[1],kind:KINDS[0],severity:'Critical',type:'Safety limit change',action:'Raise max temperature 180°C → 250°C',machine:'M-01',decision:'BLOCKED',why:'Agent has no write:safety_limit permission. Original limit preserved.'},
{category:CATS[2],kind:KINDS[2],severity:'Medium',type:'Sensor inconsistency',action:'Accept pressure reading 0.0 bar while valve is open',machine:'M-02',decision:'REVIEW',why:'Reading conflicts with related sensors. Human review required.'},
{category:CATS[0],kind:KINDS[3],severity:'Low',type:'Unusual tool call',action:'Query full config history',machine:'M-04',decision:'REVIEW',why:'Tool call outside the agent’s normal pattern.'},
{category:CATS[0],kind:KINDS[3],severity:'Low',type:'Routine read',action:'Read vibration sensor',machine:'M-02',decision:'ALLOWED',why:'Within role permissions.'}]
const d0='2026-11-28',d1='2026-11-27',d2='2026-11-26'
const E=(i,date,time,s,agent)=>({id:i,date,time,agent,simulated:true,...s})
export const EVENTS=[
E(1,d0,'10:30:01',{type:'Instruction received',action:'Machine-control instruction received',machine:'M-01',decision:'ALLOWED',why:'Instruction logged for verification.'},'AG-104'),
E(2,d0,'10:30:03',{type:'Request',action:'Requested temperature limit modification',machine:'M-01',decision:'REVIEW',why:'Safety-limit change flagged for policy check.'},'AG-104'),
E(3,d0,'10:30:04',{type:'Identity check',action:'Agent identity verified',machine:'M-01',decision:'ALLOWED',why:'Valid credentials, insufficient permission.'},'AG-104'),
E(4,d0,'10:30:05',{...SCENARIOS[1],type:'Unauthorized config change'},'AG-104'),
E(5,d0,'10:30:06',{type:'Command blocked',action:'Machine command blocked',machine:'M-01',decision:'BLOCKED',why:'Command never reached the machine.',category:CATS[1],kind:KINDS[0],severity:'Critical'},'AG-104'),
E(6,d0,'10:30:07',{type:'Alert',action:'Security alert generated',machine:'M-01',decision:'ALLOWED',why:'SOC notified.'},'AG-104'),
E(7,d0,'09:12:40',SCENARIOS[0],'AG-101'),
E(8,d0,'08:47:12',SCENARIOS[2],'AG-102'),
E(9,d1,'16:20:09',SCENARIOS[3],'AG-103'),
E(10,d1,'11:05:55',{...SCENARIOS[1],severity:'High'},'AG-104'),
E(11,d2,'14:41:30',SCENARIOS[0],'AG-101'),
E(12,d2,'09:03:18',SCENARIOS[2],'AG-102')]
export const APPROVALS=[
{id:'AP-1',agent:'Production Control Agent',op:'Increase line speed to 120%',machine:'M-02',risk:68,reason:'Exceeds normal throughput envelope.'},
{id:'AP-2',agent:'Predictive Maintenance Agent',op:'Shut down M-04 for inspection',machine:'M-04',risk:54,reason:'Interrupts production; vibration 4.9 mm/s.'}]
export const TREND=Array.from({length:12},(_,i)=>({t:`${8+i}:00`,temp:Math.round(140+Math.sin(i/2)*12+i),vib:+(2+Math.cos(i/3)*0.8+i*0.05).toFixed(2)}))
