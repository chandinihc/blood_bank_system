import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, ChevronLeft, Droplets, HeartPulse, Hospital, LayoutDashboard,
  LogOut, Menu, PackageSearch, Search, Settings as SettingsIcon, UserRound, Users, FileText,
  ClipboardList, Syringe, UserCog, X, LockKeyhole
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from './services/api';
import { useAuth } from './context/AuthContext';
import './App.css';

const bloodColors = ['#B91C35','#16856A','#172B40','#D97706','#7C3AED','#0891B2','#65A30D','#64748B'];

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form,setForm]=useState({login:'',password:''});
  const [show,setShow]=useState(false);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const submit=async e=>{
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const {data}=await api.post('/auth/login',form);
      login(data.token,data.user); navigate('/');
    } catch(err){ setError(err.response?.data?.message||'Unable to sign in'); }
    finally{setLoading(false);}
  };
  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="brand-mark"><Droplets size={32}/></div>
        <div><h1>BloodLink</h1><p>Blood Bank Management</p></div>
      </div>
      <form className="login-card" onSubmit={submit}>
        <span className="eyebrow">WELCOME BACK</span>
        <h2>Sign in to your account</h2>
        <p className="muted">Manage donor care and critical blood supply.</p>
        {error&&<div className="alert alert-danger py-2">{error}</div>}
        <label>Email or username</label>
        <input className="form-control" value={form.login} onChange={e=>setForm({...form,login:e.target.value})} required />
        <label>Password</label>
        <div className="password-wrap">
          <input type={show?'text':'password'} className="form-control" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
          <button type="button" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button>
        </div>
        <button className="btn-primary-wide" disabled={loading}>{loading?'Signing in...':'Sign in'}</button>
        <button type="button" className="forgot" onClick={async()=>alert((await api.post('/auth/forgot-password',{login:form.login})).data.message)}>Forgot password?</button>
      </form>
    </div>
  );
}

function Shell() {
  const [collapsed,setCollapsed]=useState(false);
  const [mobile,setMobile]=useState(false);
  const {user,logout}=useAuth();
  const navigate=useNavigate();
  const items=[
    ['Dashboard','/',LayoutDashboard],['Donors','/donors',Users],['Donations','/donations',HeartPulse],
    ['Blood Inventory','/inventory',Droplets],['Blood Requests','/requests',ClipboardList],
    ['Blood Issues','/issues',Syringe],['Hospitals','/hospitals',Hospital],['Patients','/patients',UserRound],
    ['Staff','/staff',UserCog],['Reports','/reports',FileText],['Settings','/settings',SettingsIcon]
  ].filter(item=>item[0]!=='Staff'||user?.role==='Admin');
  const signOut=()=>{logout();navigate('/login');};
  return (
    <div className={`app-shell ${collapsed?'collapsed':''}`}>
      <aside className={mobile?'sidebar open':'sidebar'}>
        <div className="sidebar-brand"><div className="brand-mark"><Droplets size={22}/></div>{!collapsed&&<span>BloodLink</span>}<button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div>
        <nav>
          {items.map(([label,path,Icon])=><NavLink key={path} to={path} end={path==='/'} onClick={()=>setMobile(false)}><Icon size={19}/><span>{label}</span></NavLink>)}
        </nav>
        <button className="logout" onClick={signOut}><LogOut size={19}/><span>Logout</span></button>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={()=>setMobile(!mobile)}><Menu/></button>
          <button className="collapse-button" onClick={()=>setCollapsed(!collapsed)}><ChevronLeft size={18}/></button>
          <div className="global-search"><Search size={18}/><input placeholder="Search records..." /></div>
          <div className="top-actions"><button className="icon-button"><Bell size={19}/><i/></button><div className="profile"><div className="avatar">{user?.name?.charAt(0)||'U'}</div><div><strong>{user?.name||'User'}</strong><span>{user?.role||'Staff'}</span></div></div></div>
        </header>
        <main><Routes>
          <Route path="/" element={<Dashboard/>}/>
          <Route path="/donors" element={<Donors/>}/>
          <Route path="/donations" element={<Donations/>}/>
          <Route path="/inventory" element={<Inventory/>}/>
          <Route path="/requests" element={<Requests/>}/>
          <Route path="/issues" element={<Issues/>}/>
          <Route path="/hospitals" element={<Hospitals/>}/>
          <Route path="/patients" element={<Patients/>}/>
          <Route path="/staff" element={<Staff/>}/>
          <Route path="/reports" element={<Reports/>}/>
          <Route path="/settings" element={<Settings/>}/>
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes></main>
      </div>
    </div>
  );
}

function PageHeader({title,subtitle,action}) {
  return <div className="page-header"><div><span className="eyebrow">BLOODLINK PLATFORM</span><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>;
}

function Dashboard(){
  const [data,setData]=useState(null); const [error,setError]=useState('');
  useEffect(()=>{api.get('/dashboard').then(r=>setData(r.data)).catch(e=>setError(e.response?.data?.message||'Unable to load dashboard'));},[]);
  if(error)return <div className="alert alert-danger">{error}</div>;
  if(!data)return <div className="loading">Loading dashboard...</div>;
  const s=data.summary;
  const cards=[
    ['Total Donors',s.totalDonors,Users,'red'],['Total Donations',s.totalDonations,HeartPulse,'blue'],
    ['Available Units',s.availableUnits,Droplets,'green'],['Pending Requests',s.pendingRequests,ClipboardList,'orange'],
    ['Hospitals',s.totalHospitals,Hospital,'navy'],['Blood Issues',s.totalIssues,Syringe,'purple']
  ];
  const pie=data.inventory.map((r,i)=>({name:r.blood_group,value:Number(r.available||0),color:bloodColors[i%bloodColors.length]}));
  return <>
    <PageHeader title="Dashboard" subtitle="Live blood bank operations overview"/>
    <div className="stat-grid">{cards.map(([label,value,Icon,color])=><div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon/></div><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><div><h3>Blood group distribution</h3><p>Currently available units</p></div></div>
        <div className="chart-box"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3}>{pie.map((e,i)=><Cell key={i} fill={e.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div>
      </section>
      <section className="panel"><div className="panel-head"><div><h3>Monthly donations</h3><p>Last 12 months</p></div></div>
        <div className="chart-box"><ResponsiveContainer><BarChart data={data.monthlyDonations}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{fontSize:11}}/><YAxis/><Tooltip/><Bar dataKey="donations" fill="#B91C35" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
      </section>
    </div>
    <div className="dashboard-grid lower">
      <section className="panel"><div className="panel-head"><h3>Recent donations</h3></div><Table columns={[['Donor','name'],['Blood','blood_group'],['Quantity','quantity_ml'],['Status','screening_status'],['Date','donation_date']]} rows={data.recentDonations}/></section>
      <section className="panel"><div className="panel-head"><h3>Low stock alerts</h3></div>{data.lowStock.length?data.lowStock.map(r=><div className="alert-row" key={r.blood_group}><strong>{r.blood_group}</strong><span>{r.available} units available</span></div>):<div className="empty-inline">No low-stock groups</div>}</section>
    </div>
    <div className="dashboard-grid">
      <section className="panel"><div className="panel-head"><h3>Blood requests</h3></div><div className="chart-box"><ResponsiveContainer><BarChart data={data.requestStats}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="status" tick={{fontSize:10}}/><YAxis/><Tooltip/><Bar dataKey="count" fill="#172B40" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
      <section className="panel"><div className="panel-head"><h3>Monthly blood issues</h3></div><div className="chart-box"><ResponsiveContainer><BarChart data={data.issueStats}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{fontSize:11}}/><YAxis/><Tooltip/><Bar dataKey="issues" fill="#16856A" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
    </div>
    <div className="dashboard-grid lower">
      <section className="panel"><div className="panel-head"><h3>Recent blood requests</h3></div><Table columns={[['Request','request_id'],['Hospital','hospital_name'],['Blood','blood_group'],['Units','units_required'],['Status','status']]} rows={data.recentRequests}/></section>
      <section className="panel"><div className="panel-head"><h3>Expiring units</h3></div>{data.expiring.length?data.expiring.map(r=><div className="alert-row" key={r.unit_id}><strong>#{r.unit_id} {r.blood_group}</strong><span>{r.expiry_date}</span></div>):<div className="empty-inline">No units expiring soon</div>}</section>
    </div>
  </>;
}

function Table({columns,rows,onEdit,onDelete,editLabel='Edit',deleteLabel='Delete'}) {
  return <div className="table-wrap"><table><thead><tr>{columns.map(c=><th key={c[0]}>{c[0]}</th>)}{(onEdit||onDelete)&&<th>Actions</th>}</tr></thead><tbody>
    {rows.length?rows.map((row,i)=><tr key={row.id||row.donor_id||row.hospital_id||row.patient_id||row.staff_id||row.request_id||row.issue_id||row.unit_id||row.donation_id||i}>
      {columns.map(c=><td key={c[0]}>{row[c[1]]===null||row[c[1]]===''?'-':String(row[c[1]])}</td>)}
      {(onEdit||onDelete)&&<td><div className="row-actions">{onEdit&&<button onClick={()=>onEdit(row)}>{editLabel}</button>}{onDelete&&<button className="danger" onClick={()=>onDelete(row)}>{deleteLabel}</button>}</div></td>}
    </tr>):<tr><td colSpan={columns.length+((onEdit||onDelete)?1:0)} className="empty">No records found</td></tr>}
  </tbody></table></div>;
}

function CrudPage({title,subtitle,endpoint,columns,fields,searchPlaceholder='Search...'}) {
  const [rows,setRows]=useState([]); const [open,setOpen]=useState(false); const [edit,setEdit]=useState(null); const [search,setSearch]=useState('');
  const [error,setError]=useState('');
  const load=async()=>{try{const {data}=await api.get(endpoint,{params:{search,limit:100}});setRows(data.data||[]);}catch(e){setError(e.response?.data?.message||'Unable to load records');}};
  useEffect(()=>{load();},[]);
  const submit=async e=>{
    e.preventDefault();const form=Object.fromEntries(new FormData(e.target));setError('');
    try{
      if(edit){await api.put(`${endpoint}/${edit.donor_id||edit.hospital_id||edit.patient_id||edit.unit_id||edit.request_id||edit.staff_id}`,form);}
      else await api.post(endpoint,form);
      setOpen(false);setEdit(null);load();
    }catch(e){setError(e.response?.data?.message||'Operation failed');}
  };
  const remove=async row=>{
    if(!window.confirm('Delete this record?'))return;
    const id=row.donor_id||row.hospital_id||row.patient_id||row.unit_id||row.request_id||row.staff_id;
    try{await api.delete(`${endpoint}/${id}`);load();}catch(e){setError(e.response?.data?.message||'Delete failed');}
  };
  return <>
    <PageHeader title={title} subtitle={subtitle} action={<button className="btn-primary" onClick={()=>{setEdit(null);setOpen(true)}}>+ Add new</button>}/>
    {error&&<div className="alert alert-danger py-2">{error}</div>}
    <section className="panel"><div className="toolbar"><div className="table-search"><Search size={17}/><input placeholder={searchPlaceholder} value={search} onChange={e=>setSearch(e.target.value)} onKeyUp={e=>e.key==='Enter'&&load()}/></div><button onClick={load}>Search</button></div>
      <Table columns={columns} rows={rows} onEdit={r=>{setEdit(r);setOpen(true)}} onDelete={remove}/>
    </section>
    {open&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setOpen(false)}><form className="modal-card" onSubmit={submit}><div className="modal-head"><h3>{edit?'Edit':'Add'} {title.replace(/s$/,'')}</h3><button type="button" onClick={()=>setOpen(false)}><X/></button></div><div className="form-grid">{fields.map(f=><label key={f.name}>{f.label}{f.type==='select'?<select name={f.name} defaultValue={edit?.[f.name]||''} required={f.required}>{f.options.map(o=><option key={o} value={o}>{o}</option>)}</select>:<input name={f.name} type={f.type||'text'} defaultValue={edit?.[f.name]||''} required={f.required}/>}</label>)}</div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="btn-primary" type="submit">Save record</button></div></form></div>}
  </>;
}

const donorFields=[
 {name:'name',label:'Full name',required:true},{name:'dob',label:'Date of birth',type:'date',required:true},
 {name:'gender',label:'Gender',type:'select',options:['','Male','Female','Other'],required:true},
 {name:'blood_group',label:'Blood group',type:'select',options:['A+','A-','B+','B-','AB+','AB-','O+','O-'],required:true},
 {name:'phone',label:'Phone',required:true},{name:'address',label:'Address',required:true}
];
function Donors(){return <CrudPage title="Donors" subtitle="Manage registered blood donors" endpoint="/donors" searchPlaceholder="Search donor name or phone" columns={[['ID','donor_id'],['Name','name'],['Blood group','blood_group'],['Phone','phone'],['Gender','gender'],['Last donation','last_donation_date']]} fields={donorFields}/>}
const hospitalFields=[{name:'name',label:'Hospital name',required:true},{name:'address',label:'Address',required:true},{name:'phone',label:'Phone',required:true},{name:'email',label:'Email',type:'email'}];
function Hospitals(){return <CrudPage title="Hospitals" subtitle="Hospital partners and facilities" endpoint="/hospitals" columns={[['ID','hospital_id'],['Name','name'],['Address','address'],['Phone','phone'],['Email','email']]} fields={hospitalFields}/>}
const patientFields=[{name:'name',label:'Patient name',required:true},{name:'age',label:'Age',type:'number',required:true},{name:'gender',label:'Gender',type:'select',options:['Male','Female','Other'],required:true},{name:'blood_group',label:'Blood group',type:'select',options:['A+','A-','B+','B-','AB+','AB-','O+','O-'],required:true},{name:'phone',label:'Phone',required:true},{name:'address',label:'Address'}];
function Patients(){return <CrudPage title="Patients" subtitle="Authorized patient records" endpoint="/patients" columns={[['ID','patient_id'],['Name','name'],['Age','age'],['Gender','gender'],['Blood group','blood_group'],['Phone','phone']]} fields={patientFields}/>}

function Donations(){
 const [rows,setRows]=useState([]);const [donors,setDonors]=useState([]);const [staff,setStaff]=useState([]);const [open,setOpen]=useState(false);const [edit,setEdit]=useState(null);const [error,setError]=useState('');
 const {user}=useAuth();
 const load=async()=>{const requests=[api.get('/donations'),api.get('/donors')];if(user?.role==='Admin')requests.push(api.get('/staff'));const results=await Promise.all(requests);setRows(results[0].data.data||[]);setDonors(results[1].data.data||[]);setStaff(results[2]?.data.data||[]);};
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'Unable to load donations'));},[]);
 const submit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target));try{if(edit)await api.put(`/donations/${edit.donation_id}`,body);else await api.post('/donations',body);setOpen(false);setEdit(null);load();}catch(e){setError(e.response?.data?.message||'Donation operation failed');}};
 return <><PageHeader title="Donations" subtitle="Record screened donations and create inventory" action={<button className="btn-primary" onClick={()=>{setEdit(null);setOpen(true)}}>+ Record donation</button>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><Table columns={[['ID','donation_id'],['Donor','donor_name'],['Blood','blood_group'],['Quantity (ml)','quantity_ml'],['Hemoglobin','hemoglobin'],['Status','screening_status'],['Date','donation_date']]} rows={rows} onEdit={r=>{setEdit(r);setOpen(true)}}/></section>{open&&<div className="modal-backdrop"><form className="modal-card" onSubmit={submit}><div className="modal-head"><h3>{edit?'Correct':'Record'} donation</h3><button type="button" onClick={()=>{setOpen(false);setEdit(null)}}><X/></button></div><div className="form-grid"><label>Donor<select name="donor_id" defaultValue={edit?.donor_id||''} required><option value="">Select donor</option>{donors.map(d=><option value={d.donor_id} key={d.donor_id}>{d.name}</option>)}</select></label><label>Staff<select name="staff_id" defaultValue={edit?.staff_id||''}><option value="">Select staff</option>{staff.map(s=><option value={s.staff_id} key={s.staff_id}>{s.name}</option>)}</select></label><label>Quantity (ml)<input name="quantity_ml" type="number" min="100" max="1000" defaultValue={edit?.quantity_ml||''} required/></label><label>Donation date<input name="donation_date" type="date" defaultValue={edit?.donation_date?.slice(0,10)||''} required/></label><label>Hemoglobin<input name="hemoglobin" type="number" step="0.1" min="5" max="20" defaultValue={edit?.hemoglobin||''} required/></label><label>Screening status<select name="screening_status" defaultValue={edit?.screening_status||'Pending'}><option>Pending</option><option>Passed</option><option>Failed</option></select></label></div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>{setOpen(false);setEdit(null)}}>Cancel</button><button className="btn-primary">{edit?'Save correction':'Save donation'}</button></div></form></div>}</>
}

function Inventory(){
 const [rows,setRows]=useState([]);const [error,setError]=useState('');const [open,setOpen]=useState(false);const [edit,setEdit]=useState(null);const [bgFilter,setBgFilter]=useState('');const [statusFilter,setStatusFilter]=useState('');
 const load=async()=>{const r=await api.get('/blood_units',{params:{limit:100}});setRows(r.data.data||[]);}
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'Unable to load inventory'));},[]);
 const submit=async e=>{e.preventDefault();try{const body=Object.fromEntries(new FormData(e.target));if(edit)await api.put(`/blood_units/${edit.unit_id}`,body);else await api.post('/blood_units',body);setOpen(false);setEdit(null);load();}catch(e){setError(e.response?.data?.message||'Unable to save unit');}};
 const remove=async r=>{if(!window.confirm('Delete this blood unit?'))return;try{await api.delete(`/blood_units/${r.unit_id}`);load();}catch(e){setError(e.response?.data?.message||'Unable to delete unit');}};
 const filtered=rows.filter(r=>(!bgFilter||r.blood_group===bgFilter)&&(!statusFilter||r.status===statusFilter));
 return <><PageHeader title="Blood Inventory" subtitle="Track units, components and expiry" action={<button className="btn-primary" onClick={()=>{setEdit(null);setOpen(true)}}>+ Add unit</button>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><div className="toolbar"><select value={bgFilter} onChange={e=>setBgFilter(e.target.value)}><option value="">All blood groups</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=><option key={x}>{x}</option>)}</select><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">All statuses</option>{['Available','Reserved','Issued','Expired','Quarantined'].map(x=><option key={x}>{x}</option>)}</select></div><Table columns={[['Unit ID','unit_id'],['Blood group','blood_group'],['Component','component'],['Collected','collection_date'],['Expires','expiry_date'],['Status','status']]} rows={filtered} onEdit={r=>{setEdit(r);setOpen(true)}} onDelete={remove}/></section>{open&&<div className="modal-backdrop"><form className="modal-card" onSubmit={submit}><div className="modal-head"><h3>{edit?'Update':'Add'} blood unit</h3><button type="button" onClick={()=>{setOpen(false);setEdit(null)}}><X/></button></div><div className="form-grid"><label>Blood group<select name="blood_group" defaultValue={edit?.blood_group||'A+'}>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=><option key={x}>{x}</option>)}</select></label><label>Component<select name="component" defaultValue={edit?.component||'Whole Blood'}>{['Whole Blood','Red Cells','Plasma','Platelets','Cryoprecipitate'].map(x=><option key={x}>{x}</option>)}</select></label><label>Collection date<input name="collection_date" type="date" defaultValue={edit?.collection_date?.slice(0,10)||''} required/></label><label>Expiry date<input name="expiry_date" type="date" defaultValue={edit?.expiry_date?.slice(0,10)||''} required/></label><label>Status<select name="status" defaultValue={edit?.status||'Quarantined'}><option>Quarantined</option><option>Available</option><option>Reserved</option><option>Expired</option></select></label></div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>{setOpen(false);setEdit(null)}}>Cancel</button><button className="btn-primary">{edit?'Save changes':'Add unit'}</button></div></form></div>}</>
}

function Requests(){
 const [rows,setRows]=useState([]);const [hospitals,setHospitals]=useState([]);const [patients,setPatients]=useState([]);const [open,setOpen]=useState(false);const [error,setError]=useState('');const [search,setSearch]=useState('');const [statusFilter,setStatusFilter]=useState('');
 const load=async()=>{const [r,h,p]=await Promise.all([api.get('/blood_requests',{params:{limit:100}}),api.get('/hospitals',{params:{limit:100}}),api.get('/patients',{params:{limit:100}})]);setRows(r.data.data||[]);setHospitals(h.data.data||[]);setPatients(p.data.data||[]);};
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'Unable to load requests'));},[]);
 const create=async e=>{e.preventDefault();try{await api.post('/blood_requests',Object.fromEntries(new FormData(e.target)));setOpen(false);load();}catch(e){setError(e.response?.data?.message||'Unable to create request');}};
 const updateStatus=async(r,status)=>{try{await api.put(`/requests/${r.request_id}/status`,{status});load();}catch(e){setError(e.response?.data?.message||'Unable to update status');}};
 const filtered=rows.filter(r=>(!statusFilter||r.status===statusFilter)&&(!search||String(r.request_id).includes(search)||r.blood_group.toLowerCase().includes(search.toLowerCase())));
 return <><PageHeader title="Blood Requests" subtitle="Hospital requests and fulfillment status" action={<button className="btn-primary" onClick={()=>setOpen(true)}>+ Create request</button>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><div className="toolbar"><div className="table-search"><Search size={17}/><input placeholder="Search request or blood group" value={search} onChange={e=>setSearch(e.target.value)}/></div><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">All statuses</option>{['Pending','Approved','Rejected','Partially Fulfilled','Fulfilled','Cancelled'].map(x=><option key={x}>{x}</option>)}</select></div><Table columns={[['Request','request_id'],['Blood','blood_group'],['Units','units_required'],['Urgency','urgency'],['Date','request_date'],['Status','status']]} rows={filtered} onEdit={r=>r.status==='Pending'?updateStatus(r,'Approved'):null} onDelete={r=>r.status==='Fulfilled'||r.status==='Cancelled'?null:updateStatus(r,'Cancelled')} editLabel="Approve" deleteLabel="Cancel"/></section>{open&&<div className="modal-backdrop"><form className="modal-card" onSubmit={create}><div className="modal-head"><h3>Create blood request</h3><button type="button" onClick={()=>setOpen(false)}><X/></button></div><div className="form-grid"><label>Hospital<select name="hospital_id" required><option value="">Select hospital</option>{hospitals.map(h=><option key={h.hospital_id} value={h.hospital_id}>{h.name}</option>)}</select></label><label>Patient<select name="patient_id" required><option value="">Select patient</option>{patients.map(p=><option key={p.patient_id} value={p.patient_id}>{p.name}</option>)}</select></label><label>Blood group<select name="blood_group">{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=><option key={x}>{x}</option>)}</select></label><label>Units required<input name="units_required" type="number" min="1" required/></label><label>Urgency<select name="urgency"><option>Normal</option><option>Low</option><option>High</option><option>Emergency</option></select></label><label>Request date<input name="request_date" type="date" required/></label></div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="btn-primary">Create request</button></div></form></div>}</>;
}

function Issues(){
 const [rows,setRows]=useState([]);const [requests,setRequests]=useState([]);const [open,setOpen]=useState(false);const [error,setError]=useState('');
 const load=async()=>{const [i,r]=await Promise.all([api.get('/blood_issues',{params:{limit:100}}),api.get('/blood_requests',{params:{limit:100}})]);setRows(i.data.data||[]);setRequests(r.data.data||[]);};
 useEffect(()=>{load().catch(e=>setError(e.response?.data?.message||'Unable to load issues'));},[]);
 const submit=async e=>{e.preventDefault();const form=Object.fromEntries(new FormData(e.target));const unit_ids=form.unit_ids.split(',').map(x=>Number(x.trim())).filter(Boolean);try{await api.post('/blood-issues',{request_id:Number(form.request_id),issue_date:form.issue_date,unit_ids});setOpen(false);load();}catch(e){setError(e.response?.data?.message||'Unable to issue units');}};
 return <><PageHeader title="Blood Issues" subtitle="Issue eligible units against approved requests" action={<button className="btn-primary" onClick={()=>setOpen(true)}>+ Process issue</button>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><Table columns={[['Issue','issue_id'],['Request','request_id'],['Issue date','issue_date']]} rows={rows}/></section>{open&&<div className="modal-backdrop"><form className="modal-card" onSubmit={submit}><div className="modal-head"><h3>Process blood issue</h3><button type="button" onClick={()=>setOpen(false)}><X/></button></div><div className="form-grid"><label>Request<select name="request_id" required><option value="">Select approved request</option>{requests.map(r=><option key={r.request_id} value={r.request_id}>{`#${r.request_id} - ${r.blood_group} - ${r.units_required} units`}</option>)}</select></label><label>Issue date<input name="issue_date" type="date" required/></label><label>Available unit IDs<input name="unit_ids" placeholder="101, 102" required/><small>Comma-separated IDs. Expiry, status and blood group are validated.</small></label></div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button className="btn-primary">Process issue</button></div></form></div>}</>
}

function Staff(){
 const [rows,setRows]=useState([]);const [open,setOpen]=useState(false);const [edit,setEdit]=useState(null);const [error,setError]=useState('');
 const load=async()=>api.get('/staff').then(r=>setRows(r.data.data||[])).catch(e=>setError(e.response?.data?.message||'Only administrators can manage staff'));
 useEffect(()=>{load();},[]);
 const submit=async e=>{e.preventDefault();try{const body=Object.fromEntries(new FormData(e.target));if(edit)await api.put(`/staff/${edit.staff_id}`,body);else await api.post('/staff',body);setOpen(false);setEdit(null);load();}catch(e){setError(e.response?.data?.message||'Unable to save staff');}};
 const deactivate=async r=>{if(!window.confirm('Deactivate this staff account?'))return;try{await api.delete(`/staff/${r.staff_id}`);load();}catch(e){setError(e.response?.data?.message||'Unable to deactivate staff');}};
 return <><PageHeader title="Staff" subtitle="Accounts, roles and permissions" action={<button className="btn-primary" onClick={()=>{setEdit(null);setOpen(true)}}>+ Register staff</button>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><Table columns={[['ID','staff_id'],['Name','name'],['Role','role'],['Username','username'],['Email','email'],['Active','active']]} rows={rows} onEdit={r=>{setEdit(r);setOpen(true)}} onDelete={deactivate} editLabel="Edit" deleteLabel="Deactivate"/></section>{open&&<div className="modal-backdrop"><form className="modal-card" onSubmit={submit}><div className="modal-head"><h3>{edit?'Update':'Register'} staff</h3><button type="button" onClick={()=>{setOpen(false);setEdit(null)}}><X/></button></div><div className="form-grid"><label>Name<input name="name" defaultValue={edit?.name||''} required/></label><label>Role<select name="role" defaultValue={edit?.role||'Staff'}><option>Staff</option><option>Admin</option></select></label><label>Phone<input name="phone" defaultValue={edit?.phone||''} required/></label><label>Username<input name="username" defaultValue={edit?.username||''} required/></label><label>Email<input name="email" type="email" defaultValue={edit?.email||''} required/></label><label>{edit?'New password':'Password'}<input name="password" type="password" minLength={edit?0:8} required={!edit}/></label><label>Account active<select name="active" defaultValue={String(edit?.active??true)}><option value="true">Active</option><option value="false">Inactive</option></select></label></div><div className="modal-actions"><button type="button" className="btn-secondary" onClick={()=>{setOpen(false);setEdit(null)}}>Cancel</button><button className="btn-primary">{edit?'Save changes':'Register staff'}</button></div></form></div>}</>;
}

function Reports(){
 const [type,setType]=useState('inventory');const [rows,setRows]=useState([]);const [bg,setBg]=useState('');const [from,setFrom]=useState('');const [to,setTo]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(false);
 const load=async()=>{setLoading(true);setError('');try{const r=await api.get(`/reports/${type}`,{params:{...(bg?{blood_group:bg}:{}),...(from?{from}:{}),...(to?{to}:{})}});setRows(Array.isArray(r.data?.data)?r.data.data:[]);}catch(e){setRows([]);setError(e.response?.data?.message||'Unable to generate report');}finally{setLoading(false);}};
 useEffect(()=>{load();},[type,bg,from,to]);
 const exportCsv=()=>{if(!rows.length)return;const keys=Object.keys(rows[0]);const csv=[keys.join(','),...rows.map(r=>keys.map(k=>`"${String(r[k]??'').replaceAll('"','""')}"`).join(','))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=`bloodlink-${type}-report.csv`;a.click();URL.revokeObjectURL(url);};
 const keyCols=rows.length?Object.keys(rows[0]).slice(0,12):[];
 return <><PageHeader title="Reports" subtitle="Generate operational reports and export CSV" action={<><button className="btn-secondary me-2" onClick={()=>window.print()}>Print</button><button className="btn-primary" onClick={exportCsv} disabled={!rows.length}>Export CSV</button></>}/>{error&&<div className="alert alert-danger py-2">{error}</div>}<section className="panel"><div className="toolbar"><select value={type} onChange={e=>setType(e.target.value)}><option value="donors">Total donor report</option><option value="donations">Donation history</option><option value="availability">Blood group availability</option><option value="inventory">Blood inventory</option><option value="expired">Expired blood units</option><option value="requests">Blood request report</option><option value="issues">Blood issue report</option><option value="hospital-requests">Hospital-wise requests</option><option value="monthly-donations">Monthly donation report</option><option value="staff-activity">Staff activity report</option></select><select value={bg} onChange={e=>setBg(e.target.value)}><option value="">All blood groups</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=><option key={x}>{x}</option>)}</select><input aria-label="From date" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><input aria-label="To date" type="date" value={to} onChange={e=>setTo(e.target.value)}/><button type="button" onClick={load}>Generate</button><span className="report-count">{loading?'Loading...':`${rows.length} records`}</span></div>{loading?<div className="loading">Generating report...</div>:<Table columns={keyCols.map(k=>[k.replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase()),k])} rows={rows}/>}</section></>
}

function Settings(){
 const {user}=useAuth();
 const [currentPassword,setCurrentPassword]=useState('');
 const [newPassword,setNewPassword]=useState('');
 const [confirmPassword,setConfirmPassword]=useState('');
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const [notifications,setNotifications]=useState(()=>localStorage.getItem('bloodlink_notifications')!== 'off');

 const toggleNotifications=()=>{
  const next=!notifications;
  setNotifications(next);
  localStorage.setItem('bloodlink_notifications',next?'on':'off');
 };
 const changePassword=async e=>{
  e.preventDefault();
  setMessage('');setError('');
  if(newPassword!==confirmPassword){
   setError('New password and confirmation do not match');
   return;
  }
  try{
   const {data}=await api.put('/auth/password',{currentPassword,newPassword});
   setMessage(data.message);
   setCurrentPassword('');setNewPassword('');setConfirmPassword('');
  }catch(e){
   setError(e.response?.data?.message||'Unable to change password');
  }
 };
 return <>
  <PageHeader title="Settings" subtitle="Manage account security and application preferences"/>
  {message&&<div className="alert alert-success py-2">{message}</div>}
  {error&&<div className="alert alert-danger py-2">{error}</div>}
  <div className="settings-layout">
   <section className="panel settings-card">
    <div className="settings-section-head"><div className="settings-avatar">{user?.name?.charAt(0)||'U'}</div><div><h3>Profile</h3><p>Your BloodLink account information</p></div></div>
    <div className="settings-profile-grid">
     <div><span>Full name</span><strong>{user?.name||'-'}</strong></div>
     <div><span>Username</span><strong>{user?.username||'-'}</strong></div>
     <div><span>Role</span><strong>{user?.role||'-'}</strong></div>
     <div><span>Session</span><strong>Protected with JWT</strong></div>
    </div>
   </section>
   <section className="panel settings-card">
    <div className="settings-section-head"><div className="settings-icon"><LockKeyhole size={20}/></div><div><h3>Password & security</h3><p>Update your account password</p></div></div>
    <form className="security-form" onSubmit={changePassword}>
     <label>Current password<input type="password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} required/></label>
     <label>New password<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength="8" required/></label>
     <label>Confirm new password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} minLength="8" required/></label>
     <button className="btn-primary" type="submit">Change password</button>
    </form>
   </section>
   <section className="panel settings-card">
    <div className="settings-section-head"><div className="settings-icon"><Bell size={20}/></div><div><h3>Preferences</h3><p>Personal display preferences</p></div></div>
    <div className="preference-row"><div><strong>Dashboard notifications</strong><span>Store notification preference on this device</span></div><button type="button" className={`toggle ${notifications?'on':''}`} onClick={toggleNotifications} aria-label="Toggle dashboard notifications"><span/></button></div>
   </section>
  </div>
 </>;
}

function App(){
 const {user}=useAuth();
 return <Routes><Route path="/login" element={user?<Navigate to="/" replace/>:<Login/>}/><Route path="/*" element={<ProtectedRoute><Shell/></ProtectedRoute>}/></Routes>;
}

export default App;
