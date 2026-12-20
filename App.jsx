import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import {
  PawPrint, LayoutDashboard, Users, Search, LogOut, Plus, Menu,
  X, Dog, Cat, ChevronRight, RefreshCw, AlertCircle
} from 'lucide-react';

const blankTutor = { nome: '', telefone: '', email: '', cpf: '', endereco: '' };
const blankPet = { nome: '', especie: 'Cão', raca: '', sexo: '', nascimento: '', peso: '', castrado: false, observacoes: '' };

function App() {
  const [session, setSession] = useState(null);
  const [configured, setConfigured] = useState(Boolean(supabase));
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [active, setActive] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [tutores, setTutores] = useState([]);
  const [pets, setPets] = useState([]);
  const [search, setSearch] = useState('');
  const [showTutor, setShowTutor] = useState(false);
  const [showPet, setShowPet] = useState(false);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [tutorForm, setTutorForm] = useState(blankTutor);
  const [petForm, setPetForm] = useState(blankPet);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadData();
  }, [session]);

  async function loadData() {
    if (!supabase) return;
    setLoading(true); setError('');
    const [t, p] = await Promise.all([
      supabase.from('tutores').select('*').order('nome'),
      supabase.from('pets').select('*').order('nome')
    ]);
    if (t.error || p.error) setError(t.error?.message || p.error?.message);
    setTutores(t.data || []);
    setPets(p.data || []);
    setLoading(false);
  }

  async function signIn(e) {
    e.preventDefault(); setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError('Não foi possível entrar. Confira e-mail e senha. ' + error.message);
  }

  async function signOut() { await supabase.auth.signOut(); }

  async function saveTutor(e) {
    e.preventDefault(); setSaving(true); setError('');
    const { error } = await supabase.from('tutores').insert([tutorForm]);
    if (error) setError(error.message);
    else { setShowTutor(false); setTutorForm(blankTutor); await loadData(); }
    setSaving(false);
  }

  async function savePet(e) {
    e.preventDefault(); setSaving(true); setError('');
    const payload = { ...petForm, tutor_id: selectedTutor.id, peso: petForm.peso ? Number(petForm.peso) : null, nascimento: petForm.nascimento || null };
    const { error } = await supabase.from('pets').insert([payload]);
    if (error) setError(error.message);
    else { setShowPet(false); setPetForm(blankPet); await loadData(); }
    setSaving(false);
  }

  const filteredTutors = useMemo(() => tutores.filter(t => {
    const q = search.toLowerCase();
    return !q || [t.nome, t.telefone, t.email].some(v => (v || '').toLowerCase().includes(q)) ||
      pets.some(p => p.tutor_id === t.id && (p.nome || '').toLowerCase().includes(q));
  }), [tutores, pets, search]);

  const petCount = pets.length;
  const contentTitle = active === 'tutores' ? 'Tutores e pacientes' : 'Visão geral';

  if (!configured) return <SetupNotice />;
  if (loading && !session) return <div className="loading">Carregando Mundo Animal...</div>;
  if (!session) return <Login email={email} setEmail={setEmail} password={password} setPassword={setPassword} onSubmit={signIn} error={loginError} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? 'open' : ''}`}>
        <div className="brand"><div className="brand-mark"><PawPrint size={23}/></div><div><strong>Mundo Animal</strong><small>Gestão veterinária</small></div><button className="mobile-close" onClick={() => setMobileMenu(false)}><X/></button></div>
        <div className="nav-label">MENU PRINCIPAL</div>
        <button className={`nav-item ${active === 'dashboard' ? 'selected' : ''}`} onClick={() => {setActive('dashboard');setMobileMenu(false)}}><LayoutDashboard size={19}/> Visão geral</button>
        <button className={`nav-item ${active === 'tutores' ? 'selected' : ''}`} onClick={() => {setActive('tutores');setMobileMenu(false)}}><Users size={19}/> Tutores e pets</button>
        <div className="sidebar-bottom"><div className="profile"><div className="avatar">MA</div><div><strong>Equipe Mundo Animal</strong><small>{session.user.email}</small></div></div><button className="logout" onClick={signOut}><LogOut size={17}/> Sair do sistema</button></div>
      </aside>
      {mobileMenu && <div className="scrim" onClick={() => setMobileMenu(false)} />}
      <main className="main">
        <header className="topbar"><button className="menu-button" onClick={() => setMobileMenu(true)}><Menu/></button><div><span className="eyebrow">MUNDO ANIMAL</span><h1>{contentTitle}</h1></div><button className="icon-button" onClick={loadData} title="Atualizar"><RefreshCw size={18}/></button></header>
        <div className="page-content">
          {error && <div className="alert"><AlertCircle size={18}/>{error}</div>}
          {active === 'dashboard' ? <>
            <section className="welcome"><div><span className="welcome-tag">PAINEL ADMINISTRATIVO</span><h2>Bem-vindo ao Mundo Animal!</h2><p>Gerencie os tutores e os pacientes da clínica em um só lugar.</p></div><div className="welcome-paw"><PawPrint size={74}/></div></section>
            <section className="stats">
              <Stat icon={<Users/>} label="Tutores cadastrados" value={tutores.length} tone="green"/>
              <Stat icon={<PawPrint/>} label="Pets cadastrados" value={petCount} tone="mint"/>
            </section>
            <section className="panel"><div className="panel-heading"><div><h3>Cadastros recentes</h3><p>Últimos tutores adicionados</p></div><button className="primary small" onClick={() => {setActive('tutores');setShowTutor(true)}}><Plus size={16}/> Novo tutor</button></div>
              {tutores.length ? <div className="table-wrap"><table><thead><tr><th>TUTOR</th><th>TELEFONE</th><th>PETS</th></tr></thead><tbody>{tutores.slice(0,6).map(t => <tr key={t.id}><td><strong>{t.nome}</strong></td><td>{t.telefone}</td><td>{pets.filter(p => p.tutor_id === t.id).length}</td></tr>)}</tbody></table></div> : <Empty text="Nenhum tutor cadastrado ainda. Comece adicionando o primeiro."/>}
            </section>
          </> : <>
            <div className="toolbar"><div className="search-box"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por tutor, telefone ou nome do pet..."/></div><button className="primary" onClick={() => {setTutorForm(blankTutor);setShowTutor(true)}}><Plus size={18}/> Cadastrar tutor</button></div>
            <section className="tutor-list">
              {filteredTutors.map(t => <article className="tutor-card" key={t.id}><div className="tutor-head"><div className="tutor-avatar"><Users size={20}/></div><div className="tutor-info"><h3>{t.nome}</h3><p>{t.telefone}{t.email ? ` · ${t.email}` : ''}</p></div><button className="outline small" onClick={() => {setSelectedTutor(t);setPetForm(blankPet);setShowPet(true)}}><Plus size={15}/> Adicionar pet</button></div><div className="pet-chips">{pets.filter(p => p.tutor_id === t.id).map(p => <span className="pet-chip" key={p.id}>{p.especie === 'Gato' ? <Cat size={14}/> : <Dog size={14}/>} {p.nome} <small>{p.especie}</small></span>)}{!pets.some(p => p.tutor_id === t.id) && <span className="muted">Nenhum pet cadastrado</span>}</div></article>)}
              {!filteredTutors.length && <Empty text={search ? 'Nenhum resultado encontrado.' : 'Ainda não há tutores cadastrados.'}/>}
            </section>
          </>}
        </div>
      </main>
      {showTutor && <Modal title="Cadastrar tutor" close={() => setShowTutor(false)}><form onSubmit={saveTutor} className="form-grid">
        <Field label="Nome completo *"><input required value={tutorForm.nome} onChange={e=>setTutorForm({...tutorForm,nome:e.target.value})}/></Field>
        <Field label="Telefone *"><input required value={tutorForm.telefone} onChange={e=>setTutorForm({...tutorForm,telefone:e.target.value})}/></Field>
        <Field label="E-mail"><input type="email" value={tutorForm.email} onChange={e=>setTutorForm({...tutorForm,email:e.target.value})}/></Field>
        <Field label="CPF"><input value={tutorForm.cpf} onChange={e=>setTutorForm({...tutorForm,cpf:e.target.value})}/></Field>
        <Field label="Endereço" wide><input value={tutorForm.endereco} onChange={e=>setTutorForm({...tutorForm,endereco:e.target.value})}/></Field>
        <div className="form-actions"><button type="button" className="outline" onClick={()=>setShowTutor(false)}>Cancelar</button><button className="primary" disabled={saving}>{saving?'Salvando...':'Salvar tutor'}</button></div>
      </form></Modal>}
      {showPet && selectedTutor && <Modal title={`Adicionar pet · ${selectedTutor.nome}`} close={() => setShowPet(false)}><form onSubmit={savePet} className="form-grid">
        <Field label="Nome do pet *"><input required value={petForm.nome} onChange={e=>setPetForm({...petForm,nome:e.target.value})}/></Field>
        <Field label="Espécie *"><select value={petForm.especie} onChange={e=>setPetForm({...petForm,especie:e.target.value})}><option>Cão</option><option>Gato</option><option>Outro</option></select></Field>
        <Field label="Raça"><input value={petForm.raca} onChange={e=>setPetForm({...petForm,raca:e.target.value})}/></Field>
        <Field label="Sexo"><select value={petForm.sexo} onChange={e=>setPetForm({...petForm,sexo:e.target.value})}><option value="">Não informado</option><option>Macho</option><option>Fêmea</option></select></Field>
        <Field label="Data de nascimento"><input type="date" value={petForm.nascimento} onChange={e=>setPetForm({...petForm,nascimento:e.target.value})}/></Field>
        <Field label="Peso (kg)"><input type="number" min="0" step="0.01" value={petForm.peso} onChange={e=>setPetForm({...petForm,peso:e.target.value})}/></Field>
        <Field label="Observações" wide><textarea rows="3" value={petForm.observacoes} onChange={e=>setPetForm({...petForm,observacoes:e.target.value})}/></Field>
        <label className="check-field"><input type="checkbox" checked={petForm.castrado} onChange={e=>setPetForm({...petForm,castrado:e.target.checked})}/> Castrado</label>
        <div className="form-actions"><button type="button" className="outline" onClick={()=>setShowPet(false)}>Cancelar</button><button className="primary" disabled={saving}>{saving?'Salvando...':'Salvar pet'}</button></div>
      </form></Modal>}
    </div>
  );
}

function Login({email,setEmail,password,setPassword,onSubmit,error}) {
  return <div className="login-page"><div className="login-card"><div className="login-logo"><PawPrint size={30}/></div><span className="eyebrow">SISTEMA DE GESTÃO VETERINÁRIA</span><h1>Mundo Animal</h1><p>Acesse o painel administrativo da clínica.</p><form onSubmit={onSubmit}><label>E-mail<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com"/></label><label>Senha<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha"/></label>{error && <div className="login-error">{error}</div>}<button className="primary login-submit">Entrar no sistema</button></form><small className="login-foot">Acesso restrito à equipe da clínica</small></div></div>;
}
function SetupNotice(){return <div className="setup-page"><div className="setup-card"><PawPrint size={34}/><h1>Configuração necessária</h1><p>O projeto precisa das variáveis de conexão do Supabase antes de iniciar.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code><p>Configure essas variáveis no arquivo <strong>.env</strong> (ambiente local) ou nas configurações da Vercel (publicação).</p></div></div>}
function Stat({icon,label,value,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>}
function Empty({text}){return <div className="empty"><PawPrint size={28}/><p>{text}</p></div>}
function Field({label,wide,children}){return <label className={`field ${wide?'wide':''}`}>{label}{children}</label>}
function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-title"><h2>{title}</h2><button onClick={close} className="icon-button"><X/></button></div>{children}</div></div>}

export default App;
