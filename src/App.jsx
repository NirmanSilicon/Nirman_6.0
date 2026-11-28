import {Routes,Route} from 'react-router-dom'
import Layout from './layouts/Layout'
import Overview from './pages/Overview'
import Agents from './pages/Agents'
import Quality from './pages/Quality'
import Machines from './pages/Machines'
import Threats from './pages/Threats'
import Timeline from './pages/Timeline'
import {Reports,Settings} from './pages/Reports'
export default function App(){return(
<Routes><Route element={<Layout/>}>
<Route index element={<Overview/>}/><Route path="agents" element={<Agents/>}/><Route path="quality" element={<Quality/>}/>
<Route path="machines" element={<Machines/>}/><Route path="threats" element={<Threats/>}/><Route path="timeline" element={<Timeline/>}/>
<Route path="reports" element={<Reports/>}/><Route path="settings" element={<Settings/>}/></Route></Routes>)}
