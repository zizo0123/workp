import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, Bell, BriefcaseBusiness, Building2, Check, ChevronDown,
  Clock3, Compass, FileText, LayoutDashboard, LogOut, MapPin, Menu, MessageCircle,
  Plus, Search, Settings, ShieldCheck, Sparkles, Users, X, GraduationCap, Pencil, Trash2, Sun, Moon, Tags, Camera, LocateFixed, BarChart3, Send,
} from 'lucide-react';
import { api, ouvrirCv, ouvrirMonCv } from './api';
import { offline } from './offline';
import AuthPage from './AuthPage';

const menus = {
  etudiant: [['dashboard', 'Tableau de bord', LayoutDashboard], ['offres', 'Mes offres', Search], ['applications', 'Mes candidatures', FileText], ['messages', 'Messagerie', MessageCircle], ['notifications', 'Notifications', Bell], ['profile', 'Profil', Users], ['settings', 'Paramètres', Settings]],
  entreprise: [['dashboard', 'Tableau de bord', LayoutDashboard], ['offres', 'Mes offres', BriefcaseBusiness], ['applications', 'Candidatures reçues', FileText], ['messages', 'Messagerie', MessageCircle], ['notifications', 'Notifications', Bell], ['profile', 'Profil entreprise', Building2], ['settings', 'Paramètres', Settings]],
  admin: [['dashboard', 'Tableau de bord', LayoutDashboard], ['users', 'Utilisateurs', Users], ['admin-offers', 'Offres d’emploi', BriefcaseBusiness], ['admin-applications', 'Candidatures', FileText], ['categories', 'Catégories et métiers', Tags], ['reports', 'Avis et signalements', ShieldCheck], ['messages', 'Messages', MessageCircle], ['notifications', 'Notifications', Bell], ['statistics', 'Statistiques', BarChart3], ['settings', 'Paramètres', Settings]],
};
const safeUser = () => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } };
const roleName = (role) => ({ etudiant: 'Étudiant', entreprise: 'Recruteur', admin: 'Administration' }[role] || 'Visiteur');
const fmtDate = (value) => value ? new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const DEMO_OFFER_IMAGES = [
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=82',
];
const offerImageFor = (offer) => {
  const source = offer?.image_url || offer?.image_path;
  if (source?.includes('images.unsplash.com')) return DEMO_OFFER_IMAGES[Math.max(0, Number(offer.id || 1) - 1) % DEMO_OFFER_IMAGES.length];
  return source || DEMO_OFFER_IMAGES[Math.max(0, Number(offer?.id || 1) - 1) % DEMO_OFFER_IMAGES.length];
};

export default function App() {
  const [user, setUser] = useState(safeUser);
  const [tab, setTab] = useState(() => safeUser()?.role === 'admin' ? 'dashboard' : 'home');
  const [authMode, setAuthMode] = useState('login');
  const [authRole, setAuthRole] = useState('etudiant');
  const [authIntent, setAuthIntent] = useState(null);
  const [offers, setOffers] = useState([]);
  const [myOffers, setMyOffers] = useState([]);
  const [home, setHome] = useState({ stats: {}, categories: [], entreprises: [] });
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [apps, setApps] = useState([]);
  const [profile, setProfile] = useState({});
  const [settings, setSettings] = useState({ locale: 'fr', notifications_enabled: true });
  const [notifications, setNotifications] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [activeOffer, setActiveOffer] = useState(null);
  const [admin, setAdmin] = useState({ stats: {}, users: [], offres: [] });
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [kind, setKind] = useState('tous');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [privateLoading, setPrivateLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const refreshPublic = async () => {
    try {
      const [data, list, companyList] = await Promise.all([api('accueil'), api('offres'), api('entreprises')]);
      setHome(data); setOffers(Array.isArray(list) ? list : []); setCompanies(Array.isArray(companyList) ? companyList : []);
      await offline.cacheOffers(Array.isArray(list) ? list : []);
    } catch (error) {
      const cached = await offline.getOffers().catch(() => []);
      if (!cached.length) throw error;
      setOffers(cached);
      setFeedback('Mode hors connexion : offres précédemment chargées.');
    }
  };
  const refreshPrivate = async (role = user?.role) => {
    if (!localStorage.getItem('token')) return;
    setPrivateLoading(true);
    const requests = [api('profil'), api('parametres'), api('notifications')];
    if (role === 'etudiant' || role === 'entreprise') requests.push(api('candidatures'));
    if (role === 'etudiant' || role === 'entreprise' || role === 'admin') requests.push(api('conversations'));
    if (role === 'entreprise') requests.push(api('mes-offres'));
      if (role === 'admin') requests.push(api('admin/dashboard'));
    const results = await Promise.allSettled(requests);
    const values = results.map((r) => r.status === 'fulfilled' ? r.value : null);
    let i = 0;
    if (values[i]) setProfile(values[i++]); else i++;
    if (values[i]) setSettings(values[i]); i++;
    if (values[i]) setNotifications(values[i++]); else i++;
    if (role === 'etudiant' || role === 'entreprise') { if (values[i]) setApps(values[i]); i++; }
    if (role === 'etudiant' || role === 'entreprise' || role === 'admin') { if (values[i]) setConversations(values[i]); i++; }
    if (role === 'entreprise') { if (values[i]) setMyOffers(values[i]); i++; }
    if (role === 'admin' && values[i]) setAdmin(values[i]);
    if (role === 'etudiant') {
      setPendingApplications(await offline.pendingApplications(user.id).catch(() => []));
    }
    const failedRequest = results.find((result) => result.status === 'rejected');
    if (failedRequest) setFeedback(failedRequest.reason?.message || 'Certaines données ne sont pas disponibles. Réessayez.');
    setPrivateLoading(false);
  };
  useEffect(() => { document.documentElement.dataset.theme = user && settings.theme === 'dark' ? 'dark' : 'light'; }, [user, settings.theme]);
  useEffect(() => { refreshPublic().catch((e) => setFeedback(e.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    if (user) refreshPrivate(user.role).catch((e) => setFeedback(e.message));
    else { setApps([]); setConversations([]); setNotifications([]); setProfile({}); }
  }, [user]);
  useEffect(() => {
    const handleExpiredSession = () => {
      setUser(null);
      setAuthMode('login');
      setTab('auth');
      setFeedback('Votre session a expiré. Reconnectez-vous pour continuer.');
    };
    window.addEventListener('injob:session-expired', handleExpiredSession);
    return () => window.removeEventListener('injob:session-expired', handleExpiredSession);
  }, []);
  useEffect(() => {
    const online = () => { setIsOnline(true); };
    const offlineNow = () => { setIsOnline(false); };
    window.addEventListener('online', online); window.addEventListener('offline', offlineNow);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offlineNow); };
  }, []);
  useEffect(() => {
    const closeOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) setUserMenuOpen(false);
    };
    const closeEscape = (event) => { if (event.key === 'Escape') setUserMenuOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeEscape);
    };
  }, []);
  useEffect(() => {
    if (!isOnline || !user || user.role !== 'etudiant') return;
    let cancelled = false;
    (async () => {
      const queue = await offline.pendingApplications(user.id).catch(() => []);
      for (const item of queue) {
        if (cancelled) return;
        try {
          const form = new FormData();
          form.append('message', item.message); form.append('client_request_id', item.request_id);
          form.append('cv', new File([item.cv], item.file_name, { type: 'application/pdf' }));
          await api(`offres/${item.offer_id}/candidatures`, { method: 'POST', body: form });
          await offline.removePendingApplication(item.request_id);
        } catch { break; }
      }
      if (!cancelled) refreshPrivate(user.role).catch(() => {});
    })();
    return () => { cancelled = true; };
  }, [isOnline, user]);

  const run = async (action, success) => {
    setBusy(true); setFeedback('');
    try {
      await action();
      if (success) setFeedback(success);
      void Promise.all([refreshPublic().catch(() => {}), user ? refreshPrivate(user.role) : Promise.resolve()]);
    }
    catch (e) { setFeedback(e.message || 'Une erreur est survenue.'); }
    finally { setBusy(false); }
  };
  const auth = async (e) => {
    e.preventDefault(); const form = e.currentTarget; const fields = Object.fromEntries(new FormData(form));
    setBusy(true); setFeedback('');
    try {
      const registering = authMode === 'register';
      const { user: logged, token } = await api(registering ? 'register' : 'login', { method: 'POST', body: registering ? { ...fields, role: authRole } : fields });
      localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(logged));
      setUser(logged);
      if (authIntent?.type === 'apply') {
        if (logged.role === 'etudiant') { setActiveOffer(authIntent.offer); setTab('apply'); setFeedback('Connexion réussie. Reprenez votre candidature ci-dessous.'); }
        else { setTab('dashboard'); setFeedback('Cette offre est réservée aux candidatures étudiantes.'); }
      } else if (authIntent?.type === 'publish') {
        setTab(logged.role === 'entreprise' ? 'publish' : 'dashboard');
        setFeedback(logged.role === 'entreprise' ? 'Connexion réussie. Vous pouvez publier votre offre.' : 'La publication d’offres est réservée aux recruteurs.');
      } else { setTab('dashboard'); setFeedback('Connexion réussie. Bienvenue sur WorkUp.'); }
      setAuthIntent(null);
    } catch (e) { setFeedback(e.message); }
    finally { setBusy(false); }
  };
  const logout = async () => {
    await api('logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); setTab('home'); setFeedback('Vous êtes déconnecté.');
  };
  const filtered = useMemo(() => offers.filter((o) => {
    const text = `${o.titre} ${o.ville} ${o.type} ${o.entreprise?.name || ''} ${o.category?.name || ''} ${o.competences || ''}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (!city || o.ville.toLowerCase().includes(city.toLowerCase())) && (kind === 'tous' || o.type === kind);
  }), [offers, query, city, kind, user]);

  const openAuth = (role = 'etudiant', mode = 'login', intent = null) => { setAuthRole(role); setAuthMode(mode); setAuthIntent(intent); setTab('auth'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const applyForOffer = (offer) => {
    if (!user) { openAuth('etudiant', 'login', { type: 'apply', offer }); return; }
    if (user.role !== 'etudiant') { setFeedback('La candidature est réservée aux comptes étudiants.'); return; }
    setActiveOffer(offer); setTab('apply');
  };
  const publishOffer = () => {
    if (!user) { openAuth('entreprise', 'login', { type: 'publish' }); return; }
    if (user.role !== 'entreprise') { setFeedback('La publication d’offres est réservée aux recruteurs.'); return; }
    setTab('publish');
  };
  const viewOffer = (offer) => { setActiveOffer(offer); setTab('offer-detail'); };
  const viewCompany = async (company) => {
    setSelectedCompany(company); setTab('company-detail');
    try { setSelectedCompany(await api(`entreprises/${company.id}`)); }
    catch (error) { setFeedback(error.message); }
  };
  const goToSection = (id) => {
    setUserMenuOpen(false); setMobileMenu(false); setTab('home');
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 0);
  };
  const searchOffers = async (event) => {
    event?.preventDefault();
    if (user?.role === 'admin') { setTab('admin-offers'); return; }
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (city.trim()) params.set('ville', city.trim());
    if (kind !== 'tous') params.set('type', kind);
    setLoading(true); setFeedback('');
    try { const results = await api('offres' + (params.size ? '?' + params.toString() : '')); setOffers(Array.isArray(results) ? results : []); setTab('offers-public'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (error) { setFeedback(error.message || 'La recherche est indisponible pour le moment.'); }
    finally { setLoading(false); }
  };
  const reportOffer = (offer) => {
    if (!user) { openAuth('etudiant'); return; }
    const reason = window.prompt('Motif du signalement (ex. offre expirée, contenu inapproprié) :');
    if (!reason?.trim()) return;
    run(() => api(`offres/${offer.id}/signalement`, { method: 'POST', body: { reason: reason.trim() } }), 'Signalement transmis à l’administration.');
  };
  const submitApplication = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!isOnline) {
      try {
        const requestId = await offline.enqueueApplication(user.id, activeOffer.id, form.get('message'), form.get('cv'));
        setPendingApplications(await offline.pendingApplications(user.id)); setTab('applications');
        setFeedback(`Brouillon enregistré hors connexion (${requestId.slice(0, 8)}). Il n’est pas encore envoyé.`);
      } catch (error) { setFeedback(`Impossible d’enregistrer ce brouillon : ${error.message}`); }
      return;
    }
    form.append('client_request_id', crypto.randomUUID());
    run(() => api(`offres/${activeOffer.id}/candidatures`, { method: 'POST', body: form }), 'Votre candidature a été envoyée.').then(() => setTab('applications'));
  };
  const openConversation = async (conversation) => {
    setActiveConversation(conversation); setTab('messages');
    try { setMessages(await api(`conversations/${conversation.id}/messages`)); }
    catch (e) { setFeedback(e.message); }
  };
  const submitMessage = (e) => {
    e.preventDefault(); const body = new FormData(e.currentTarget).get('body'); const form = e.currentTarget;
    run(async () => { await api(`conversations/${activeConversation.id}/messages`, { method: 'POST', body: { body } }); form.reset(); setMessages(await api(`conversations/${activeConversation.id}/messages`)); }, 'Message envoyé.');
  };

  const go = (value) => {
    if (user?.role === 'admin' && ['home', 'offers-public', 'companies-public', 'company-detail', 'offer-detail'].includes(value)) value = 'dashboard';
    setTab(value); setMobileMenu(false); setUserMenuOpen(false); setFeedback('');
    window.setTimeout(() => {
      if (value === 'offers-public') document.getElementById('offres')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 0);
  };
  const activeMenu = user ? menus[user.role] || menus.etudiant : [];
  const unread = notifications.filter((n) => !n.read_at).length;
  const accountImage = user?.role === 'entreprise'
    ? profile.profile?.logo_url || profile.profile?.cover_url
    : profile.profile?.avatar_url || profile.profile?.cover_url;

  return <div className="site-shell">
    {!user || ['home', 'offers-public', 'companies-public', 'company-detail', 'offer-detail', 'legal-conditions', 'legal-privacy', 'auth'].includes(tab) ? <>
      <header className="public-nav"><button className="wordmark" onClick={() => go('home')} aria-label="WorkUp, accueil"><span className="brand-icon"><BriefcaseBusiness size={18}/></span>WorkUp<span className="brand-dot">.</span></button><nav className="public-links" aria-label="Navigation principale"><button onClick={() => go('home')}>Accueil</button><button onClick={() => go('offers-public')}>Offres</button><button onClick={() => goToSection('pourquoi')}>Fonctionnalités</button><button onClick={() => goToSection('a-propos')}>À propos</button><button onClick={() => { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>Contact</button></nav><form className="header-search" onSubmit={searchOffers}><Search size={16}/><input aria-label="Rechercher une offre" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une offre"/></form><button type="button" className="public-mobile-toggle" aria-label="Ouvrir le menu" aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}><Menu size={20}/></button><div className="nav-actions">{user ? <div className="user-menu-wrap public-user-menu" ref={userMenuRef}><button className="user-menu public-user-profile" aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen((open) => !open)} aria-label="Ouvrir le menu profil"><span className="user-avatar small">{accountImage ? <img src={accountImage} alt=""/> : user.name?.slice(0, 1).toUpperCase()}</span><span>{user.name?.split(' ')[0]}</span><ChevronDown size={14}/></button>{userMenuOpen && <div className="user-dropdown">{activeMenu.map(([key, label, Icon]) => <button key={key} onClick={() => go(key)}><Icon size={16}/>{label}</button>)}<button className="dropdown-logout" onClick={logout}><LogOut size={16}/>Se déconnecter</button></div>}</div> : <><button className="login-link" onClick={() => openAuth()}>Se connecter</button><button className="button button-primary button-small" onClick={() => openAuth('etudiant', 'register')}>S'inscrire <ArrowRight size={14}/></button></>}</div></header>
      {mobileMenu && <nav className="mobile-public-menu" aria-label="Navigation mobile"><button onClick={() => go('home')}>Accueil</button><button onClick={() => go('offers-public')}>Offres</button><button onClick={() => goToSection('pourquoi')}>Fonctionnalités</button><button onClick={() => goToSection('a-propos')}>À propos</button><button onClick={() => { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>Contact</button></nav>}
      {tab === 'auth' ? <AuthPage role={authRole} mode={authMode} setMode={setAuthMode} setRole={setAuthRole} onSubmit={auth} busy={busy} feedback={feedback} onBack={() => go('home')}/>
      : tab === 'companies-public' ? <CompaniesPage companies={companies} onOpen={viewCompany}/>
      : tab === 'company-detail' ? <CompanyDetailsPage company={selectedCompany} onOffer={viewOffer} onBack={() => go('companies-public')}/>
      : tab === 'offer-detail' ? <OfferDetailsPage offer={activeOffer} user={user} onApply={applyForOffer} onCompany={viewCompany} onBack={() => go('offers-public')}/>
      : tab === 'legal-conditions' || tab === 'legal-privacy' ? <LegalInfoPage type={tab} onBack={() => go('home')}/>
      : <>
        <section className="hero-section"><div className="hero-glow"/><div className="hero-copy"><div className="pill"><span className="pulse-dot"/> LA RENCONTRE ENTRE TALENTS ET OPPORTUNITÉS</div><h1>La suite de votre<br/>parcours commence <span>ici.</span></h1><p>Découvrez des stages et des emplois qui vous ressemblent. Rejoignez les entreprises qui attendent vos idées.</p><div className="hero-actions"><button className="button button-primary hero-primary-action" onClick={() => go('offers-public')}>Explorer les offres <ArrowRight size={17}/></button><button className="button button-outline hero-secondary-action" onClick={() => user ? publishOffer() : openAuth('entreprise', 'register')}>Recruter avec WorkUp</button></div><div className="hero-caption"><span><Check size={15}/> Opportunités vérifiées</span><span><Check size={15}/> Candidature simplifiée</span></div></div><div className="hero-visual"><img className="hero-photo" src="https://images.unsplash.com/photo-1521737711867-e3b97375f902" alt="Equipe professionnelle en collaboration" loading="lazy"/><div className="hero-ring ring-a"/><div className="hero-ring ring-b"/><div className="floating-chip chip-top"><span className="chip-icon purple"><BriefcaseBusiness size={17}/></span><span><b>Nouvelle opportunité</b><small>Stage · Casablanca</small></span></div><div className="visual-panel"><div className="visual-panel-head"><span className="visual-kicker">VOTRE PROCHAINE ÉTAPE</span><span className="visual-spark"><Sparkles size={19}/></span></div><h3>Construisez<br/>votre avenir.</h3><div className="visual-line"/><div className="visual-stats"><span><b>{home.stats?.offres ?? 0}</b><small>offres actives</small></span><span><b>{home.stats?.entreprises ?? 0}</b><small>entreprises</small></span></div><div className="visual-people"><span className="people-avatar pa1">S</span><span className="people-avatar pa2">Y</span><span className="people-avatar pa3">I</span><small>Les talents de demain sont ici</small></div></div><div className="floating-chip chip-bottom"><span className="chip-check"><Check size={15}/></span><span><b>Profil remarqué !</b><small>Votre candidature avance</small></span></div><span className="orbit-star star-one">✳</span><span className="orbit-star star-two">✦</span></div></section>
        <section className="role-section"><div className="section-heading centered"><span className="eyebrow">À CHACUN SON ESPACE</span><h2>Votre prochaine étape,<br/><span>à votre façon.</span></h2></div><div className="role-grid"><button className="role-card student-role" onClick={() => user ? user.role === 'etudiant' ? go('offers-public') : setFeedback('Cet espace est réservé aux étudiants.') : openAuth('etudiant', 'register')}><img className="role-card-photo" src={DEMO_OFFER_IMAGES[0]} alt="Etudiante preparant une candidature" loading="lazy"/><span className="role-icon"><GraduationCap size={23}/></span><span className="role-label">POUR LES TALENTS</span><strong>Je suis <span className="role-highlight">étudiant</span></strong><p>Trouvez un stage, révélez vos compétences et suivez chaque candidature.</p><span className="role-features"><i><Search size={16}/>Trouver un stage</i><i><FileText size={16}/>Postuler facilement</i><i><ShieldCheck size={16}/>Suivre mes candidatures</i></span><span className="role-cta">Découvrir les offres <ArrowRight size={16}/></span></button><button className="role-card recruiter-role" onClick={() => user ? publishOffer() : openAuth('entreprise', 'register')}><img className="role-card-photo" src={DEMO_OFFER_IMAGES[5]} alt="Equipe de recruteurs en reunion" loading="lazy"/><span className="role-icon"><Building2 size={23}/></span><span className="role-label">POUR LES ENTREPRISES</span><strong>Je suis <span className="role-highlight">recruteur</span></strong><p>Publiez vos besoins, rencontrez les bons profils et recrutez autrement.</p><span className="role-features"><i><Plus size={16}/>Publier une offre</i><i><Users size={16}/>Découvrir des talents</i><i><LayoutDashboard size={16}/>Gérer les candidatures</i></span><span className="role-cta">Publier une offre <ArrowRight size={16}/></span></button></div></section>
        <section className="stats-strip"><Stat number={home.stats?.etudiants ?? 0} label="talents inscrits"/><Stat number={home.stats?.entreprises ?? 0} label="entreprises"/><Stat number={home.stats?.offres ?? offers.length} label="opportunités actives"/><Stat number={home.stats?.candidatures ?? apps.length} label="candidatures"/></section>
        <section className="content-section offers-public" id="offres"><div className="section-heading"><div><span className="eyebrow">LES OPPORTUNITÉS DU MOMENT</span><h2>Un avenir à <span>découvrir.</span></h2><p>Des équipes qui recherchent déjà votre prochain talent.</p></div><button className="button button-ghost" onClick={() => go('offers-public')}>Toutes les offres <ArrowRight size={15}/></button></div>{tab === 'offers-public' && <PublicOfferFilters query={query} setQuery={setQuery} city={city} setCity={setCity} kind={kind} setKind={setKind} total={filtered.length} onSubmit={searchOffers}/>}<div className="offer-grid">{(tab === 'offers-public' ? filtered : offers.slice(0, 6)).map((offer) => <OfferCard key={offer.id} offer={offer} user={user} onApply={() => applyForOffer(offer)} onDetail={() => viewOffer(offer)}/> )}</div>{loading && <div className="loading-line">Chargement des opportunités…</div>}{!loading && offers.length === 0 && <Empty title="Les premières opportunités arrivent bientôt" text="Revenez bientôt pour découvrir les offres publiées par nos entreprises."/>}</section>
        <section className="category-section" id="categories"><div className="section-heading"><div><span className="eyebrow">TROUVEZ VOTRE VOIE</span><h2>Un domaine. <span>Mille possibilités.</span></h2></div><ArrowDown className="heading-arrow"/></div><div className="category-grid">{(home.categories?.length ? home.categories : [{ name: 'Informatique et développement' }, { name: 'Data et intelligence artificielle' }, { name: 'Marketing digital' }, { name: 'Design et UX/UI' }, { name: 'Finance et comptabilité' }, { name: 'Réseaux et cybersécurité' }, { name: 'Ressources humaines' }, { name: 'Commerce et gestion' }]).map((c, i) => <button key={c.id || c.name} className="category-item" onClick={() => { setQuery(c.name); go('offers-public'); document.getElementById('offres')?.scrollIntoView({ behavior: 'smooth' }); }}><span className={`category-symbol cs-${i % 6}`}>{['⌘', '◉', '✦', '◇', '↗', '⌁'][i % 6]}</span><span><b>{c.name}</b><small>{offers.filter((o) => o.category?.name === c.name).length} opportunités</small></span><ArrowRight size={15}/></button>)}</div></section>
        <section className="partner-section" id="a-propos"><div className="partner-copy"><span className="eyebrow">ILS FONT CONFIANCE AUX TALENTS</span><h2>Les équipes qui<br/><span>font bouger les lignes.</span></h2><p>Des entreprises marocaines qui investissent dans les talents et les idées de demain.</p><button className="button button-ghost" onClick={() => user ? publishOffer() : openAuth('entreprise', 'register')}>Rejoindre les recruteurs <ArrowRight size={15}/></button></div><div className="partner-grid">{(home.entreprises?.length ? home.entreprises : [{ name: 'TechNova Maroc' }, { name: 'Digital Solutions' }, { name: 'Atlas Software' }, { name: 'FutureTech' }, { name: 'SmartWeb' }]).slice(0, 5).map((c, i) => <button type="button" className="partner-card" key={c.id || c.name} onClick={() => viewCompany(c)}>{(c.company_profile || c.companyProfile)?.logo_url ? <img className="partner-mark" src={(c.company_profile || c.companyProfile).logo_url} alt="" /> : <span className={`partner-mark pm-${i % 5}`}>{c.name?.slice(0, 1)}</span>}<b>{c.company_profile?.company_name || c.companyProfile?.company_name || c.name}</b><small>{c.company_profile?.sector || c.companyProfile?.sector || 'Partenaire WorkUp'}</small></button>)}</div></section>
        <section className="why-section" id="pourquoi"><div className="why-orb"/><div className="why-heading"><span className="eyebrow">PENSÉ POUR VOTRE RÉUSSITE</span><h2>Le bon contact.<br/><span>Au bon moment.</span></h2><p>Chaque étape de votre parcours mérite une expérience plus simple et plus humaine.</p></div><div className="why-grid"><Benefit icon={Search} title="Recherche pertinente" text="Repérez rapidement les opportunités adaptées à votre profil et à votre ville."/><Benefit icon={FileText} title="Candidature simplifiée" text="Déposez votre dossier sans multiplier les formulaires et les plateformes."/><Benefit icon={Clock3} title="Suivi en temps réel" text="Gardez un œil sur l’avancement de vos candidatures et les réponses reçues."/><Benefit icon={ShieldCheck} title="Entreprises engagées" text="Des recruteurs identifiés et des échanges directs autour des opportunités."/></div></section>
        <section className="city-section"><span className="eyebrow">PARTOUT AU MAROC</span><h2>De nouvelles opportunités,<br/><span>près de chez vous.</span></h2><MoroccoMap city={city || (tab === 'offers-public' ? offers[0]?.ville : '')} companyLabel={tab === 'offers-public' ? offers[0]?.entreprise?.company_profile?.company_name || offers[0]?.entreprise?.name : ''}/></section>
        
      </>}
      <PublicFooter onLogin={() => user ? go('profile') : openAuth()} onRegisterCandidate={() => openAuth('etudiant', 'register')} onRegisterRecruiter={() => openAuth('entreprise', 'register')} onNavigate={go}/>
    </> : <div className={`workspace ${user.role === 'admin' ? 'admin-workspace' : ''}`}><aside className={`workspace-sidebar ${mobileMenu ? 'menu-open' : ''}`}><button className="workspace-brand" onClick={() => go(user.role === 'admin' ? 'dashboard' : 'home')}><span className="brand-icon"><BriefcaseBusiness size={17}/></span>WorkUp<span className="brand-dot">.</span></button><div className="workspace-role">ESPACE {roleName(user.role).toUpperCase()}</div>{user.role !== 'admin' && <nav className="workspace-public-nav"><button onClick={() => go('home')}>Accueil</button><button onClick={() => go('offers-public')}>Offres publiques</button><button onClick={() => go('companies-public')}>Entreprises</button></nav>}<nav>{activeMenu.map(([key, label, Icon]) => <button key={key} className={tab === key ? 'selected' : ''} onClick={() => go(key)}><Icon size={17}/>{label}{key === 'notifications' && unread > 0 && <span className="menu-badge">{unread}</span>}</button>)}</nav><div className="sidebar-footer"><button className="sidebar-user" onClick={() => go(user.role === 'admin' ? 'settings' : 'profile')}><span className="user-avatar sidebar-avatar">{accountImage ? <img src={accountImage} alt=""/> : user.name?.slice(0, 1).toUpperCase()}</span><span><b>{user.role === 'admin' ? 'WorkUp' : user.name}</b><small>{user.role === 'admin' ? 'Admin' : roleName(user.role)}</small></span><ChevronDown size={15}/></button>{user.role === 'admin' && <button className="sidebar-logout" onClick={logout}><LogOut size={16}/>Déconnexion</button>}</div></aside><main className="workspace-main"><header className="workspace-topbar"><button className="workspace-brand-top" onClick={() => go('home')}><span className="brand-icon"><BriefcaseBusiness size={16}/></span>WorkUp</button><button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={19}/></button><div className="workspace-crumb">WorkUp <span>/</span> {activeMenu.find((x) => x[0] === tab)?.[1] || 'Vue d’ensemble'}</div><form className="workspace-header-search" onSubmit={searchOffers}><Search size={17}/><input aria-label="Rechercher une offre" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={user.role === 'admin' ? 'Rechercher dans WorkUp...' : 'Rechercher une offre...'}/></form><nav className="workspace-global-links" aria-label="Navigation du site"><button onClick={() => go('home')}>Accueil</button><button onClick={() => go('offers-public')}>Offres</button><button onClick={() => goToSection('pourquoi')}>Fonctionnalités</button><button onClick={() => goToSection('a-propos')}>À propos</button><button onClick={() => { window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }}>Contact</button></nav><div className="topbar-tools"><button className="icon-button notif-button" title="Notifications" onClick={() => go('notifications')}><Bell size={17}/>{unread > 0 && <i/>}</button><div className={`user-menu-wrap ${user.role === 'admin' ? 'admin-top-user' : ''}`} ref={userMenuRef}><button className="user-menu" aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen((open) => !open)}><span className="user-avatar small">{accountImage ? <img src={accountImage} alt=""/> : user.name?.slice(0, 1).toUpperCase()}</span><span className="user-menu-copy"><b>{user.name?.split(' ')[0]}</b><small>{roleName(user.role)}</small></span><ChevronDown size={14}/></button>{userMenuOpen && <div className="user-dropdown">{activeMenu.map(([key, label, Icon]) => <button key={key} onClick={() => go(key)}><Icon size={16}/>{label}</button>)}<button className="dropdown-logout" onClick={logout}><LogOut size={16}/>Se déconnecter</button></div>}</div></div></header><div className="workspace-content">{feedback && <div className="toast" role="status"><span>{feedback}</span><button onClick={() => setFeedback('')}><X size={15}/></button></div>}{tab === 'dashboard' && <Dashboard user={user} offers={user.role === 'entreprise' ? myOffers : offers} apps={apps} conversations={conversations} notifications={notifications} onGo={go} admin={admin}/ >}{tab === 'offres' && <OffersPage offers={user.role === 'entreprise' ? myOffers : filtered} user={user} categories={home.categories} onDetail={viewOffer} onApply={(offer) => { setActiveOffer(offer); setTab('apply'); }} onCreate={() => setTab('publish')} onUpdate={(o, data) => run(() => api(`offres/${o.id}`, { method: 'PATCH', body: data }), 'Offre mise à jour.')}/ >}{tab === 'publish' && <PublishPage categories={home.categories} busy={busy} onSubmit={(body) => run(() => api('offres', { method: 'POST', body }), 'Votre offre est publiée.')}/ >}{tab === 'apply' && <ApplyPage offer={activeOffer} profile={profile.profile} onSubmit={submitApplication}/ >}{tab === 'applications' && <ApplicationsPage apps={apps} pending={pendingApplications} offers={offers} user={user} onCv={id => run(() => ouvrirCv(id))} onStatus={(c, statut) => run(() => api(`candidatures/${c.id}`, { method: 'PATCH', body: { statut } }), `Candidature mise à jour : ${statut}.`)} onOpenMessage={(c) => { let conv = conversations.find((x) => x.offre_id === c.offre_id && (user.role === 'entreprise' ? x.student_id === c.user_id : x.company_id === c.offre?.user_id)); if (conv) openConversation(conv); }}/ >}{user.role === 'admin' && tab === 'admin-applications' && <AdminApplications/>}{tab === 'profile' && <ProfilePage user={user} profile={profile.profile || {}} avatarUrl={profile.profile?.avatar_url} hasCv={profile.has_cv} hasLogo={profile.has_logo} hasCover={profile.has_cover} coverUrl={profile.profile?.cover_url} onCover={(form) => run(async () => { const result = await api('profil/couverture', { method: 'POST', body: new FormData(form) }); setProfile((current) => ({ ...current, profile: result.profile, has_cover: true })); }, 'Photo de couverture enregistrée.')} onAvatar={(form) => run(async () => { const result = await api('profil/avatar', { method: 'POST', body: new FormData(form) }); setProfile((current) => ({ ...current, profile: result.profile, has_avatar: true })); }, 'Photo enregistrée.')} onLogo={(form) => run(async () => { const result = await api('profil/logo', { method: 'POST', body: new FormData(form) }); setProfile((current) => ({ ...current, profile: result.profile, has_logo: true })); }, 'Logo enregistré.')} onSave={(body) => run(async () => { const saved = await api('profil', { method: 'PUT', body }); setProfile(saved); setUser(saved.user); localStorage.setItem('user', JSON.stringify(saved.user)); }, 'Profil enregistré.')} onCv={(form) => run(async () => { const result = await api('profil/cv', { method: 'POST', body: new FormData(form) }); setProfile((current) => ({ ...current, ...result })); }, 'CV enregistré.')} onDownload={() => run(() => ouvrirMonCv())}/ >}{tab === 'messages' && <MessagesPage conversations={conversations} active={activeConversation} messages={messages} user={user} onOpen={openConversation} onSend={submitMessage}
      onClear={() => window.confirm('Vider toute la messagerie ?') && run(async () => { await api('conversations', { method: 'DELETE' }); setActiveConversation(null); setMessages([]); }, 'Messagerie videe.')}
      onClearConversation={(conversation) => run(async () => { await api('conversations/' + conversation.id, { method: 'DELETE' }); setActiveConversation(null); setMessages([]); }, 'Conversation masquee.')}
      onEditMessage={(id, body) => run(async () => { await api('conversations/' + activeConversation.id + '/messages/' + id, { method: 'PATCH', body: { body } }); setMessages(await api('conversations/' + activeConversation.id + '/messages')); }, 'Message modifie.')}
      loading={privateLoading} onDeleteMessage={(message) => window.confirm('Supprimer ce message ?') && run(async () => { await api('conversations/' + activeConversation.id + '/messages/' + message.id, { method: 'DELETE' }); setMessages(await api('conversations/' + activeConversation.id + '/messages')); }, 'Message supprime.')}/ >}{tab === 'notifications' && <NotificationsPage items={notifications} onRead={(item) => run(() => api('notifications/' + item.id + '/lu', { method: 'PATCH' }), 'Notification marquee comme lue.')}
      onDelete={(item) => run(async () => { await api('notifications/' + item.id, { method: 'DELETE' }); setNotifications((current) => current.filter((notification) => notification.id !== item.id)); }, 'Notification supprimée.')}
      loading={privateLoading} onClear={() => window.confirm('Vider toutes les notifications ?') && run(async () => { await api('notifications', { method: 'DELETE' }); setNotifications([]); }, 'Notifications supprim?es.')}/ >}{user.role === 'admin' && tab === 'statistics' && <AdminStatistics admin={admin}/ >}{tab === 'settings' && <SettingsPage user={user} settings={settings} profile={profile.profile || {}} avatarUrl={profile.profile?.avatar_url} onAvatar={(form) => run(async () => { const result = await api('profil/avatar', { method: 'POST', body: new FormData(form) }); setProfile((current) => ({ ...current, profile: result.profile, has_avatar: true })); }, 'Photo enregistr' + String.fromCharCode(233) + 'e.')} onProfileSave={(body) => run(async () => { const saved = await api('profil', { method: 'PUT', body }); setProfile(saved); setUser(saved.user); localStorage.setItem('user', JSON.stringify(saved.user)); }, 'Profil enregistr' + String.fromCharCode(233) + '.')} onPassword={(body) => run(() => api('mot-de-passe', { method: 'PATCH', body }), 'Mot de passe modifi' + String.fromCharCode(233) + '.')} onSave={(body) => run(async () => { const next = await api('parametres', { method: 'PUT', body }); setSettings(next); }, 'Pr' + String.fromCharCode(233) + 'f' + String.fromCharCode(233) + 'rences enregistr' + String.fromCharCode(233) + 'es.')}/ >}{tab === 'categories' && <AdminCategories/>}{tab === 'reports' && <AdminReports/>}{tab === 'users' && <AdminUsers admin={admin} onStatus={(u, status) => run(() => api(`admin/users/${u.id}/status`, { method: 'PATCH', body: { status } }), `Compte ${status === 'active' ? 'réactivé' : 'suspendu'}.`)}/ >}{tab === 'admin-offers' && <AdminOffers admin={admin} query={query} onDelete={(offer) => run(() => api(`admin/offres/${offer.id}`, { method: 'DELETE' }), 'Offre supprimée.')}/ >}{user.role === 'admin' && tab === 'offres' && <AdminOffers admin={admin} query={query} onDelete={(offer) => run(() => api(`admin/offres/${offer.id}`, { method: 'DELETE' }), 'Offre supprimée.')}/ >}</div>{user.role !== 'admin' && <PublicFooter onLogin={() => go('profile')} onRegisterCandidate={() => go('profile')} onRegisterRecruiter={() => go('profile')} onNavigate={go}/>}</main></div>}
  </div>;
}

function Stat({ number, label }) { return <div className="stat-item"><strong>{Number(number || 0).toLocaleString('fr-FR')}</strong><span>{label}</span></div>; }
function Benefit({ icon: Icon, title, text }) { return <div className="benefit"><span><Icon size={19}/></span><h3>{title}</h3><p>{text}</p></div>; }
function OfferCard({ offer, onApply, onDetail, publicView = false, user }) {
  const image = offerImageFor(offer);
  const company = offer.entreprise;
  const logo = company?.company_profile?.logo_url;
  const action = onDetail || onApply;
  return <article className="offer-card offer-card-compact">
    <div className="offer-art" style={{ backgroundImage: `linear-gradient(90deg,rgba(37,20,75,.18),rgba(37,20,75,.02)),url("${image}")` }}><img className="offer-art-image" src={image} alt={`Illustration de l’offre ${offer.titre}`} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }}/><span>{offer.category?.name || (offer.type === 'stage' ? 'Stage' : 'Emploi')}</span></div>
    <div className="offer-card-body"><div className="offer-company offer-company-compact">{logo ? <img className="company-logo-mini" src={logo} alt={`Logo de ${company.name}`}/> : <span className="company-monogram" aria-hidden="true">{company?.name?.slice(0, 1) || 'E'}</span>}<b>{company?.company_profile?.company_name || company?.name || 'Entreprise'}</b></div><h3>{offer.titre}</h3><div className="offer-details"><span><MapPin size={15}/>{offer.ville}</span><span className={'type-tag ' + offer.type}>{offer.type === 'stage' ? 'Stage' : 'Emploi'}</span></div>{offer.salary && <strong className="offer-salary">{offer.salary}</strong>}<small className="offer-published">Publié le {fmtDate(offer.created_at)}</small><button className="button button-primary button-small" onClick={action}>Voir les détails</button></div>
  </article>;
}
function Empty({ title, text, children }) { return <div className="empty-box"><span className="empty-mark"><Sparkles size={20}/></span><h3>{title}</h3><p>{text}</p>{children}</div>; }
function MoroccoMap({ city, companyLabel }) {
  const [myPosition, setMyPosition] = useState(null);
  const [mapError, setMapError] = useState('');
  const cityPoints = {
    agadir: [30.4278, -9.5981], casablanca: [33.5731, -7.5898], rabat: [34.0209, -6.8416],
    marrakech: [31.6295, -7.9811], tanger: [35.7595, -5.834], fes: [34.0331, -5.0003],
    oujda: [34.6814, -1.9086], tetouan: [35.5889, -5.3626],
  };
  const key = (city || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const center = myPosition || cityPoints[key] || [31.7917, -7.0926];
  const span = myPosition || cityPoints[key] ? 0.22 : 7.1;
  const bbox = [center[1] - span, center[0] - span, center[1] + span, center[0] + span].join(',');
  const mapSrc = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + center[0] + ',' + center[1];
  const locateMe = () => {
    setMapError('');
    if (!navigator.geolocation) { setMapError('La géolocalisation n’est pas disponible sur cet appareil.'); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => setMyPosition([position.coords.latitude, position.coords.longitude]),
      () => setMapError('Autorisez la localisation pour afficher votre position.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };
  return <div className="city-map">{(city || companyLabel) && <p className="map-result-label">{companyLabel ? companyLabel + ' - ' : ''}{city || 'Localisation estim' + String.fromCharCode(0x00e9) + 'e'}</p>}<button className="map-locate-button" aria-label="Afficher ma position" title="Afficher ma position" onClick={locateMe}><LocateFixed size={18}/></button><iframe title="Carte des villes couvertes au Maroc" loading="lazy" src={mapSrc} referrerPolicy="no-referrer-when-downgrade"/>{mapError && <small className="map-error">{mapError}</small>}</div>;
}

function PublicFooter({ onLogin, onRegisterCandidate, onRegisterRecruiter, onNavigate, minimal = false }) {
  return <footer className={`public-footer ${minimal ? 'minimal-footer' : ''}`}>
    {minimal ? <button className="footer-logo" onClick={() => onNavigate('home')}><span className="brand-icon"><BriefcaseBusiness size={16}/></span>WorkUp<span className="brand-dot">.</span></button> : <>
      <div className="footer-main">
        <div className="footer-brand-block">
          <button className="footer-logo" onClick={() => onNavigate('home')}><span className="brand-icon"><BriefcaseBusiness size={16}/></span>WorkUp<span className="brand-dot">.</span></button>
          <p className="footer-description">La plateforme marocaine qui relie les talents et les entreprises partout au Royaume.</p>
        </div>
        <div className="footer-column"><h3>Plateforme</h3><button onClick={() => onNavigate('home')}>Accueil</button><button onClick={() => onNavigate('offers-public')}>Offres</button><button onClick={() => onNavigate('home')}>Fonctionnalités</button><button onClick={() => onNavigate('home')}>À propos</button></div>
        <div className="footer-column"><h3>Compte</h3><button onClick={onLogin}>Connexion</button><button onClick={onRegisterCandidate}>Inscription candidat</button><button onClick={onRegisterRecruiter}>Inscription recruteur</button></div>
        <div className="footer-column"><h3>Légal</h3><button onClick={() => onNavigate('legal-conditions')}>Conditions d’utilisation</button><button onClick={() => onNavigate('legal-privacy')}>Confidentialité</button><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Contact</button></div>
      </div>
      <div className="footer-contact-row">
        <a href="mailto:contact@workup.ma"><span className="footer-contact-icon"><MessageCircle size={15}/></span><span><b>Email</b><small>contact@workup.ma</small></span></a>
        <a href="tel:+212522000000"><span className="footer-contact-icon"><Send size={15}/></span><span><b>Téléphone</b><small>+212 5 22 00 00 00</small></span></a>
        <span><span className="footer-contact-icon"><MapPin size={15}/></span><span><b>Adresse</b><small>Agadir, Maroc</small></span></span>
      </div>
      <div className="footer-copyright">© 2026 WorkUp. Tous droits réservés. — Emploi au Maroc</div>
    </>}
  </footer>;
}

function PageTitle({ eyebrow, title, text, action }) { return <div className="page-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div>; }
function Dashboard({ user, offers, apps, conversations, notifications, onGo, admin }) {
  const counts = {
    pending: apps.filter((item) => ['En attente', 'Envoyée'].includes(item.statut)).length,
    accepted: apps.filter((item) => item.statut === 'Acceptée').length,
    refused: apps.filter((item) => item.statut === 'Refusée').length,
    messages: conversations.reduce((total, item) => total + Number(item.non_lus || 0), 0),
    notifications: notifications.filter((item) => !item.read_at).length,
  };
  const company = user.role === 'entreprise';
  const isAdmin = user.role === 'admin';
  const activeOffers = offers.filter((item) => item.statut === 'active');
  return <><PageTitle eyebrow={isAdmin ? 'ADMINISTRATION' : company ? 'ESPACE RECRUTEUR' : 'ESPACE CANDIDAT'} title="Tableau de bord" text={isAdmin ? 'Vue globale de l’activité de la plateforme.' : `Bienvenue, ${user.name?.split(' ')[0]}. Voici les dernières nouvelles de votre espace.`}/>
    
    <div className="kpi-grid">{isAdmin ? <><Kpi icon={Users} label="Utilisateurs" value={admin.stats?.utilisateurs}/><Kpi icon={GraduationCap} label="Candidats" value={admin.stats?.etudiants}/><Kpi icon={Building2} label="Recruteurs" value={admin.stats?.entreprises}/><Kpi icon={BriefcaseBusiness} label="Offres actives" value={admin.stats?.offres_actives}/><Kpi icon={FileText} label="Candidatures en attente" value={admin.stats?.candidatures_en_attente}/></> : company ? <><Kpi icon={BriefcaseBusiness} label="Offres publiées" value={offers.length}/><Kpi icon={Users} label="Candidatures reçues" value={apps.length}/><Kpi icon={Clock3} label="En attente" value={counts.pending}/><Kpi icon={Check} label="Acceptées" value={counts.accepted}/><Kpi icon={MessageCircle} label="Messages non lus" value={counts.messages}/><Kpi icon={Bell} label="Notifications" value={counts.notifications}/></> : <><Kpi icon={FileText} label="Candidatures envoyées" value={apps.length}/><Kpi icon={Clock3} label="En attente" value={counts.pending}/><Kpi icon={Check} label="Acceptées" value={counts.accepted}/><Kpi icon={X} label="Refusées" value={counts.refused}/><Kpi icon={MessageCircle} label="Messages non lus" value={counts.messages}/><Kpi icon={Bell} label="Notifications" value={counts.notifications}/></>}</div>
    <div className="dashboard-grid"><section className="panel recent-panel"><div className="panel-heading"><div><span className="eyebrow">ACTIVITÉ RÉCENTE</span><h2>{isAdmin ? 'Accès rapides' : company ? 'Candidatures récentes' : 'Mes dernières candidatures'}</h2></div>{!isAdmin && <button className="inline-link" onClick={() => onGo('applications')}>Tout voir</button>}</div>{isAdmin ? <div className="quick-links"><button onClick={() => onGo('users')}><Users/>Gérer les utilisateurs</button><button onClick={() => onGo('admin-applications')}><FileText/>Consulter les candidatures</button><button onClick={() => onGo('admin-offers')}><BriefcaseBusiness/>Modérer les offres</button></div> : apps.length ? apps.slice(0, 5).map((item) => <div className="activity-row" key={item.id}><span className="activity-icon"><FileText size={16}/></span><span className="activity-info"><b>{item.offre?.titre || 'Offre'}</b><small>{company ? item.etudiant?.name : item.offre?.entreprise?.name || 'Candidature'}</small></span><StatusBadge status={item.statut}/></div>) : <Empty title="Aucune candidature pour le moment" text={company ? 'Les candidatures reçues apparaîtront ici.' : 'Consultez les offres pour envoyer votre première candidature.'}/>}</section>
      <section className="panel shortcut-panel"><div className="panel-heading"><div><span className="eyebrow">À SUIVRE</span><h2>{company ? 'Mes offres récentes' : isAdmin ? 'Activité de la plateforme' : 'Offres récemment publiées'}</h2></div></div>{(isAdmin ? admin.recent_offres || [] : activeOffers).slice(0, 5).map((offer) => <button className="shortcut" key={offer.id} onClick={() => onGo(isAdmin ? 'admin-offers' : 'offres')}><span className="shortcut-offer-logo">{offer.entreprise?.company_profile?.logo_url ? <img src={offer.entreprise.company_profile.logo_url} alt=""/> : <BriefcaseBusiness size={16}/>}</span>{offer.titre}<small>{offer.entreprise?.name || user.name} - {offer.ville}</small></button>)}{!activeOffers.length && !isAdmin && <p>Aucune offre active à afficher.</p>}</section></div>
    {!isAdmin && <div className="dashboard-lower-grid"><section className="panel"><div className="panel-heading"><h2>Derniers messages</h2><button className="inline-link" onClick={() => onGo('messages')}>Messagerie</button></div>{conversations.slice(0, 3).map((item) => <button className="dashboard-message-row" key={item.id} onClick={() => onGo('messages')}><MessageCircle size={16}/><span>{company ? item.etudiant?.name : item.entreprise?.name}</span>{item.non_lus > 0 && <b>{item.non_lus}</b>}</button>)}{!conversations.length && <p>Aucun message récent.</p>}</section><section className="panel"><div className="panel-heading"><h2>Notifications récentes</h2><button className="inline-link" onClick={() => onGo('notifications')}>Tout voir</button></div>{notifications.slice(0, 3).map((item) => <div className="dashboard-notice" key={item.id}><b>{item.title}</b><small>{item.body}</small></div>)}{!notifications.length && <p>Aucune notification récente.</p>}</section></div>}
  </>;
}
function Kpi({ icon: Icon, label, value }) { return <div className="kpi-card"><span className="kpi-icon"><Icon size={18}/></span><div><strong>{Number(value || 0).toLocaleString('fr-FR')}</strong><small>{label}</small></div></div>; }
function StatusBadge({ status }) { const key = status === 'Acceptée' ? 'success' : status === 'Refusée' ? 'danger' : status === 'En examen' || status === 'Présélectionnée' ? 'progress' : 'waiting'; return <span className={`status-badge ${key}`}>{status}</span>; }

function OffersPage({ offers, user, onApply, onCreate, onUpdate, onDetail }) {
  const [search, setSearch] = useState(''); const [type, setType] = useState('tous'); const [edit, setEdit] = useState(null);
  const list = offers.filter((offer) => `${offer.titre} ${offer.ville} ${offer.category?.name || ''}`.toLowerCase().includes(search.toLowerCase()) && (type === 'tous' || offer.type === type));
  return <><PageTitle eyebrow={user.role === 'entreprise' ? 'RECRUTEMENT' : 'OPPORTUNITÉS'} title={user.role === 'entreprise' ? 'Mes offres' : 'Offres d’emploi et de stage'} text={user.role === 'entreprise' ? 'Publiez et gérez vos annonces depuis un seul endroit.' : 'Recherchez une opportunité et consultez ses détails.'} action={user.role === 'entreprise' && <button className="button button-primary" onClick={onCreate}><Plus size={16}/>Publier une offre</button>}/><div className="filters-bar"><label className="filter-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un métier ou une ville"/></label><select value={type} onChange={(event) => setType(event.target.value)}><option value="tous">Tous les contrats</option><option value="stage">Stages</option><option value="emploi">Emplois</option></select><span className="filter-total">{list.length} offre(s)</span></div>{list.length ? <div className="offer-grid workspace-offers">{list.map((offer) => <OfferCard key={offer.id} offer={offer} user={user} onApply={() => onApply(offer)} onDetail={() => user.role === 'entreprise' ? setEdit(offer) : onDetail(offer)}/>)}</div> : <Empty title="Aucune offre trouvée" text="Modifiez votre recherche ou réinitialisez les filtres."/>}{edit && <div className="modal-backdrop" onClick={() => setEdit(null)}><div className="modal-card" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setEdit(null)}><X size={18}/></button><span className="eyebrow">GESTION DE L’ANNONCE</span><h2>{edit.titre}</h2><p>{edit.ville} · {edit.type}</p><div className="modal-actions"><button className="button button-secondary" onClick={() => { onUpdate(edit, { statut: edit.statut === 'pause' ? 'active' : 'pause' }); setEdit(null); }}>{edit.statut === 'pause' ? 'Réactiver l’offre' : 'Mettre en pause'}</button><button className="button button-outline" onClick={() => { onUpdate(edit, { statut: 'cloturee' }); setEdit(null); }}>Clôturer l’offre</button></div></div></div>}</>;
}
function PublishPage({ categories, onSubmit, busy }) { return <><PageTitle eyebrow="VOTRE PROCHAINE RENCONTRE" title="Publier une offre" text="Présentez le poste et les missions pour attirer les bons profils."/><form className="panel form-panel" onSubmit={(e) => { e.preventDefault(); onSubmit(new FormData(e.currentTarget)); }}><div className="form-grid"><label className="wide">Intitulé du poste<input name="titre" required maxLength="150" placeholder="Ex. Stage Développeur React.js"/></label><label>Type de contrat<select name="type"><option value="stage">Stage</option><option value="emploi">Emploi</option></select></label><label>Ville<input name="ville" required placeholder="Casablanca"/></label><label>Domaine<select name="category_id"><option value="">Choisir un domaine</option>{categories.map((c) => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Durée<input name="duree" placeholder="Ex. 3 à 6 mois ou CDI"/></label><label>Date limite<input name="date_limite" type="date" min={new Date().toISOString().slice(0, 10)}/></label><label>Mode de travail<select name="mode_travail"><option value="Sur site">Sur site</option><option value="Hybride">Hybride</option><option value="À distance">À distance</option></select></label><label className="wide">Compétences recherchées<input name="competences" placeholder="React, communication, analyse…"/></label><label className="wide">Image de l’offre<FileDropzone name="image" accept="image/png,image/jpeg,image/webp" helper="JPG, PNG ou WebP, 4 Mo maximum" previewImage previewShape="rounded"/></label><label className="wide">Description, missions et profil<textarea name="description" rows="6" required maxLength="5000" placeholder="Décrivez les missions, les compétences souhaitées et l’environnement de travail…"/></label></div><div className="form-actions"><span>Les champs obligatoires sont marqués automatiquement.</span><button className="button button-primary" disabled={busy}>{busy ? 'Publication…' : 'Publier l’offre'}<ArrowRight size={15}/></button></div></form></>; }
function ApplyPage({ offer, profile, onSubmit }) { if (!offer) return <Empty title="Choisissez une offre" text="Retournez au catalogue pour sélectionner une opportunité."/>; return <><PageTitle eyebrow="CANDIDATURE" title="Postuler à cette offre" text="Vérifiez votre dossier avant de l’envoyer."/><article className="panel apply-offer"><span className={`type-tag ${offer.type}`}>{offer.type}</span><h2>{offer.titre}</h2><p>{offer.entreprise?.name} - {offer.ville}</p></article><form className="panel form-panel" onSubmit={onSubmit} encType="multipart/form-data"><label>Message de motivation<textarea name="message" rows="5" required maxLength="2000" placeholder="Présentez brièvement votre intérêt pour cette opportunité…"/></label><label>CV en PDF<FileDropzone name="cv" accept="application/pdf" helper="PDF uniquement ? 2 Mo maximum" required/></label><div className="form-actions"><span>Votre candidature sera confirmée après l’enregistrement par le serveur.</span><button className="button button-primary">Envoyer ma candidature <ArrowRight size={15}/></button></div></form></>; }
function ApplicationsPage({ apps, pending = [], offers = [], user, onCv, onStatus, onOpenMessage }) { const [filter, setFilter] = useState('tous'); const list = apps.filter((c) => filter === 'tous' || c.statut === filter); return <><PageTitle eyebrow="SUIVI PERSONNEL" title={user.role === 'etudiant' ? 'Mes candidatures' : 'Candidatures reçues'} text={user.role === 'etudiant' ? 'Retrouvez chaque étape de vos démarches.' : 'Consultez les profils et faites avancer vos recrutements.'}/><OfflineQueue pending={pending} offers={offers}/>
    <div className="filters-bar"><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="tous">Tous les statuts</option>{['En attente', 'En examen', 'Présélectionnée', 'Acceptée', 'Refusée'].map((s) => <option key={s}>{s}</option>)}</select><span className="filter-total">{list.length} candidature{list.length !== 1 ? 's' : ''}</span></div>{list.length ? <div className="application-list">{list.map((c) => <article className="application-card" key={c.id}><div className="application-main"><span className="app-company-icon"><BriefcaseBusiness size={17}/></span><div><h3>{c.offre?.titre || 'Offre'}</h3><p>{user.role === 'entreprise' ? `${c.etudiant?.name} · ${c.etudiant?.email}` : c.offre?.entreprise?.name} · déposée le {fmtDate(c.created_at)}</p></div><StatusBadge status={c.statut}/></div><p className="application-message">{c.message}</p><div className="application-actions"><button className="button button-outline" onClick={() => onCv(c.id)}><FileText size={15}/>Télécharger le CV</button>{user.role === 'entreprise' && <><button className="button button-secondary" onClick={() => onOpenMessage(c)}><MessageCircle size={15}/>Écrire</button><select className="status-select" value={c.statut} onChange={(e) => onStatus(c, e.target.value)}><option value="En attente">En attente</option><option value="En examen">En examen</option><option value="Présélectionnée">Présélectionnée</option><option value="Acceptée">Acceptée</option><option value="Refusée">Refusée</option></select></>}</div></article>)}</div> : <Empty title="Aucune candidature pour le moment" text={user.role === 'etudiant' ? 'Explorez les offres et postulez à celles qui vous intéressent.' : 'Les candidatures reçues sur vos offres apparaîtront ici.'}/>}</>; }
function OfflineQueue({ pending, offers }) { if (!pending.length) return null; return <section className="local-queue"><div className="local-queue-title"><span><Clock3 size={17}/></span><div><b>Brouillons hors connexion</b><small>Ils seront envoyés après le retour de la connexion, puis confirmés par le serveur.</small></div><em>{pending.length}</em></div>{pending.map((item) => <div className="local-queue-row" key={item.request_id}><span><b>{offers.find((o) => o.id === item.offer_id)?.titre || 'Offre sauvegardée'}</b><small>Préparé le {fmtDate(item.created_at)} · PDF prêt à synchroniser</small></span><StatusBadge status="Brouillon local"/></div>)}</section>; }

function FileDropzone({ name, accept, helper, required = false, currentUrl = null, previewImage = false, previewShape = 'circle' }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(currentUrl);
  const inputRef = useRef(null);
  const pick = (next) => {
    if (!next) return;
    setFile(next);
    setPreview(previewImage && next.type.startsWith('image/') ? URL.createObjectURL(next) : currentUrl);
  };
  const clear = (event) => {
    event.stopPropagation();
    setFile(null);
    setPreview(currentUrl);
    if (inputRef.current) inputRef.current.value = '';
  };
  return <div className={'file-dropzone ' + (previewImage ? 'file-image-dropzone file-preview-' + previewShape : 'file-generic-dropzone')}
    onDragOver={(event) => event.preventDefault()}
    onDrop={(event) => { event.preventDefault(); const next = event.dataTransfer.files?.[0]; if (next && inputRef.current) { const transfer = new DataTransfer(); transfer.items.add(next); inputRef.current.files = transfer.files; pick(next); } }}>
    <input ref={inputRef} className="file-input-hidden" type="file" name={name} accept={accept} required={required && !file} onChange={(event) => pick(event.target.files?.[0])}/>
    {previewImage && <button type="button" className="file-preview-button" aria-label="Choisir une image" onClick={() => inputRef.current?.click()}>{preview ? <img src={preview} alt={'Aper' + String.fromCharCode(231) + 'u du fichier s' + String.fromCharCode(233) + 'lectionn' + String.fromCharCode(233)}/> : <Camera size={21}/>}<span className="file-camera-badge"><Camera size={13}/></span></button>}
    <div className="file-drop-copy"><div className="file-picker-row"><button type="button" className="file-pick-button" onClick={() => inputRef.current?.click()}>{file ? 'Remplacer' : 'Parcourir'}</button><span>{file?.name || 'Aucun fichier choisi'}</span></div><small>{helper}</small></div>
    {file && <button type="button" className="file-clear" onClick={clear}>Retirer</button>}
  </div>;
}
function ProfilePage({ user, profile, hasCv, hasLogo, hasCover, coverUrl, avatarUrl, onAvatar, onLogo, onCover, onSave, onCv, onDownload }) {
  const company = user.role === 'entreprise';
  return <><PageTitle eyebrow={company ? 'VOTRE ENTREPRISE' : 'VOTRE PARCOURS'} title={company ? 'Profil entreprise' : 'Profil professionnel'} text="Gérez vos informations, votre formation et vos documents."/>{!company && <section className="panel profile-photo-panel"><div><h2>Photo de profil</h2><p>JPG, PNG ou WebP, 4 Mo maximum</p></div><form onSubmit={(event) => { event.preventDefault(); onAvatar(event.currentTarget); }}><FileDropzone name="avatar" accept="image/png,image/jpeg,image/webp" helper="JPG, PNG ou WebP, 4 Mo maximum" previewImage currentUrl={avatarUrl}/><button className="button button-primary file-save-compact">Enregistrer</button></form></section>}
    <form className="panel form-panel" key={user.email} onSubmit={(event) => { event.preventDefault(); onSave(Object.fromEntries(new FormData(event.currentTarget))); }}><div className="form-grid"><label>{company ? 'Nom du contact' : 'Nom complet'}<input name="name" required defaultValue={user.name}/></label><label><span>Adresse e-mail</span><input name="email" type="email" required defaultValue={user.email}/></label>{company ? <><label>Nom de l’entreprise<input name="company_name" required defaultValue={profile.company_name || user.name}/></label><label>Secteur d’activité<input name="sector" defaultValue={profile.sector || ''}/></label><label>Ville<input name="city" defaultValue={profile.city || ''}/></label><label>Téléphone<input name="phone" defaultValue={profile.phone || ''}/></label><label>Site web<input type="url" name="website" defaultValue={profile.website || ''} placeholder="https://"/></label><label className="wide">Présentation<textarea name="description" rows="5" defaultValue={profile.description || ''}/></label></> : <><label>Téléphone<input name="phone" defaultValue={profile.phone || ''}/></label><label>Ville<input name="city" defaultValue={profile.city || ''}/></label><label>Établissement<input name="school" defaultValue={profile.school || ''}/></label><label>Diplôme / formation<input name="degree" defaultValue={profile.degree || ''}/></label><label>Domaine<input name="field" defaultValue={profile.field || ''}/></label><label>Niveau<input name="level" defaultValue={profile.level || ''}/></label><label className="wide">Compétences<input name="skills" defaultValue={profile.skills || ''} placeholder="React, communication, analyse"/></label><label className="wide">À propos<textarea name="bio" rows="4" defaultValue={profile.bio || ''}/></label><label>LinkedIn<input type="url" name="linkedin_url" defaultValue={profile.linkedin_url || ''}/></label><label>GitHub<input type="url" name="github_url" defaultValue={profile.github_url || ''}/></label></>}</div><div className="form-actions"><span>Vos modifications seront enregistrées sur votre compte.</span><button className="button button-primary">Enregistrer le profil</button></div></form>{company && <CompanyLogo hasLogo={hasLogo} logoUrl={profile.logo_url} hasCover={hasCover} coverUrl={coverUrl} onLogo={onLogo} onCover={onCover}/ >}{!company && <section className="panel cv-panel"><div><b>Mon CV</b><p>Déposez un CV PDF et remplacez-le à tout moment.</p></div><form onSubmit={(event) => { event.preventDefault(); onCv(event.currentTarget); }}><FileDropzone name="cv" accept="application/pdf" helper="PDF uniquement à 5 Mo maximum" required/><button className="button button-secondary">Enregistrer le CV</button></form>{hasCv && <button className="button button-outline" onClick={onDownload}>Télécharger mon CV</button>}</section>}</>;
}
function CompanyLogo({ hasLogo, logoUrl, hasCover, coverUrl, onLogo, onCover }) {
  return <>
    <section className="panel company-logo-panel"><div><h2>Logo de l’entreprise</h2><p>{hasLogo ? 'Remplacez le logo si nécessaire.' : 'Ajoutez le logo de votre entreprise.'}</p></div><form onSubmit={(event) => { event.preventDefault(); onLogo(event.currentTarget); }}><FileDropzone name="logo" accept="image/png,image/jpeg,image/webp" helper="JPG, PNG ou WebP ? 2 Mo maximum" previewImage currentUrl={logoUrl} previewShape="rounded" required/><button className="button button-primary file-save-compact">Enregistrer</button></form></section>
    <section className="panel company-logo-panel"><div><h2>Photo de couverture</h2><p>{hasCover ? 'Remplacez la photo si nécessaire.' : 'Ajoutez une image au profil public de l’entreprise.'}</p></div><form onSubmit={(event) => { event.preventDefault(); onCover(event.currentTarget); }}><FileDropzone name="cover" accept="image/png,image/jpeg,image/webp" helper="JPG, PNG ou WebP à 5 Mo maximum" previewImage currentUrl={coverUrl} previewShape="cover" required/><button className="button button-primary file-save-compact">Enregistrer</button></form></section>
  </>;
}

function MessagesPage({ conversations, active, messages, user, onOpen, onSend, onClear, onClearConversation, onEditMessage, onDeleteMessage, loading = false }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const beginEdit = (message) => { setEditing(message.id); setDraft(message.body); };
  const saveEdit = async (event) => { event.preventDefault(); await onEditMessage(editing, draft); setEditing(null); setDraft(''); };
  return <>
    <PageTitle eyebrow={'\u00c9CHANGES DIRECTS'} title="Messagerie" text={'\u00c9changez dans le cadre de vos candidatures et recrutements.'}
      action={conversations.length > 0 && <button className="icon-action" title="Vider la messagerie" aria-label="Vider la messagerie" onClick={onClear}><Trash2 size={19}/><span>Vider la messagerie</span></button>}/>
    <div className="messenger"><aside className="conversation-list">{conversations.length ? conversations.map((c) => { const person = user.role === 'etudiant' ? c.entreprise : c.etudiant; return <button className={active?.id === c.id ? 'active' : ''} key={c.id} onClick={() => onOpen(c)}><span className="user-avatar">{person?.name?.slice(0, 1) || 'P'}</span><span><b>{person?.name || 'Conversation'}</b><small>{c.offre?.titre || 'Échange WorkUp'}</small></span>{c.non_lus > 0 && <i/>}</button>; }) : <p className="conversation-empty">{loading ? "Chargement des conversations..." : 'Aucune conversation. Une discussion devient disponible apr' + String.fromCharCode(232) + 's une candidature.'}</p>}</aside>
    <section className="message-pane">{active ? <><div className="message-heading"><span className="user-avatar">{(user.role === 'etudiant' ? active.entreprise?.name : active.etudiant?.name)?.slice(0, 1) || 'P'}</span><div><b>{user.role === 'etudiant' ? active.entreprise?.name : active.etudiant?.name}</b><small>{active.offre?.titre || 'Echange'}</small></div><button className="icon-action message-clear-action" title="Vider cette conversation" aria-label="Vider cette conversation" onClick={() => onClearConversation(active)}><Trash2 size={18}/></button></div>
    <div className="message-stream">{messages.map((m) => <div key={m.id} className={"message-bubble " + (m.sender_id === user.id ? 'mine' : '')}><div className="message-bubble-content">{editing === m.id ? <form className="message-edit-form" onSubmit={saveEdit}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} required maxLength="3000"/><button className="button button-primary">Enregistrer</button><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Annuler</button></form> : <p>{m.body}</p>}<small>{fmtDate(m.created_at)} - {m.sender?.name}</small></div>{(m.sender_id === user.id || user.role === 'admin') && editing !== m.id && <div className="message-actions"><button className="icon-action" title="Modifier le message" aria-label="Modifier le message" onClick={() => beginEdit(m)}><Pencil size={15}/></button><button className="icon-action danger" title="Supprimer le message" aria-label="Supprimer le message" onClick={() => onDeleteMessage(m)}><Trash2 size={15}/></button></div>}</div>)}</div>
    {user.role !== 'admin' && <form className="message-compose" onSubmit={onSend}><input name="body" required maxLength="3000" placeholder={String.fromCharCode(0x00C9) + "crire un message..."}/><button className="button button-primary" aria-label="Envoyer le message"><Send size={17}/></button></form>}</> : <div className="message-placeholder"><MessageCircle size={28}/><b>Vos conversations apparaîtront ici</b><span>Sélectionnez une discussion dans la liste.</span></div>}</section></div></>;
}
function NotificationsPage({ items, onRead, onDelete, onClear, loading = false }) {
  return <>
    <PageTitle eyebrow={"RESTEZ INFORM" + String.fromCharCode(201)} title="Notifications" text="Les nouvelles importantes concernant votre espace."
      action={items.length > 0 && <button className="icon-action" title="Vider les notifications" aria-label="Vider les notifications" onClick={onClear}><Trash2 size={19}/><span>Tout vider</span></button>}/>
    {loading && !items.length ? <div className="loading-line">Chargement des notifications...</div> : items.length ? <div className="notification-list">{items.map((n) => <article className={"notification-card " + (n.read_at ? '' : 'unread')} key={n.id}><span className="notification-icon"><Bell size={17}/></span><div><b>{n.title}</b><p>{n.body}</p><small>{fmtDate(n.created_at)}</small></div><div className="notification-actions">{!n.read_at && <button className="button button-outline" onClick={() => onRead(n)}>Marquer comme lue</button>}<button className="icon-action danger" title="Supprimer la notification" aria-label="Supprimer la notification" onClick={() => onDelete(n)}><Trash2 size={17}/></button></div></article>)}</div> : <Empty title="Vous etes a jour" text="Les notifications de candidatures et de messages apparaitront ici."/>}
  </>;
}
function SettingsPage({ user, settings, profile = {}, avatarUrl, onAvatar, onProfileSave, onSave, onPassword }) {
  const [theme, setTheme] = useState(settings.theme === 'dark' ? 'dark' : 'light');
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notifications_enabled ?? true);
  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  }, [theme]);
  const saveTheme = (next) => { setTheme(next); onSave({ theme: next }); };
  const saveNotifications = (enabled) => { setNotificationsEnabled(enabled); onSave({ notifications_enabled: enabled }); };
  const dark = theme === 'dark';
  return <>
    <PageTitle eyebrow={user.role === 'admin' ? 'ADMINISTRATION' : 'PR' + String.fromCharCode(0x00c9) + 'F' + String.fromCharCode(0x00c9) + 'RENCES'} title={'Param' + String.fromCharCode(0x00e8) + 'tres'} text={'Choisissez votre th' + String.fromCharCode(0x00e8) + 'me et g' + String.fromCharCode(0x00e9) + 'rez votre s' + String.fromCharCode(0x00e9) + 'curit' + String.fromCharCode(0x00e9) + '.'}/>
    <section className="panel settings-panel simple-settings">
      <div className="settings-row">
        <span className="settings-symbol">{dark ? <Moon size={18}/> : <Sun size={18}/>}</span>
        <div><b>Apparence</b><p>{dark ? 'Mode sombre' : 'Mode clair'}</p></div>
        <button className={dark ? 'toggle on' : 'toggle'} aria-pressed={dark} aria-label={dark ? 'Passer au mode clair' : 'Passer au mode sombre'} onClick={() => saveTheme(dark ? 'light' : 'dark')}><i/></button>
      </div>
      <div className="settings-row">
        <span className="settings-symbol"><Bell size={18}/></span>
        <div><b>Notifications</b><p>{notificationsEnabled ? 'Notifications activ' + String.fromCharCode(0x00e9) + 'es' : 'Notifications d' + String.fromCharCode(0x00e9) + 'sactiv' + String.fromCharCode(0x00e9) + 'es'}</p></div>
        <button className={notificationsEnabled ? 'toggle on' : 'toggle'} aria-pressed={notificationsEnabled} aria-label={'Activer ou d' + String.fromCharCode(0x00e9) + 'sactiver les notifications'} onClick={() => saveNotifications(!notificationsEnabled)}><i/></button>
      </div>
    </section>
    {user.role === 'admin' && <><ChangePassword onSubmit={onPassword}/><AdminProfileSettings user={user} profile={profile} avatarUrl={avatarUrl} onAvatar={onAvatar} onSave={onProfileSave}/></>}
    {user.role !== 'admin' && <ChangePassword onSubmit={onPassword}/>}
  </>;
}
function AdminProfileSettings({ user, profile, avatarUrl, onAvatar, onSave }) {
  return <section className="panel settings-panel admin-profile-settings"><h2>Profil administrateur</h2><div className="admin-profile-layout"><form className="admin-profile-avatar" onSubmit={(event) => { event.preventDefault(); onAvatar(event.currentTarget); }}><FileDropzone name="avatar" accept="image/png,image/jpeg,image/webp" helper="JPG, PNG ou WebP, 4 Mo maximum" previewImage currentUrl={avatarUrl} previewShape="circle"/><button className="button button-outline">Enregistrer la photo</button></form><form className="form-grid admin-profile-form" onSubmit={(event) => { event.preventDefault(); onSave(Object.fromEntries(new FormData(event.currentTarget))); }}><label><span>Nom complet</span><input name="name" defaultValue={user.name} required/></label><label>Adresse e-mail<input name="email" type="email" defaultValue={user.email} required/></label><label><span>{'R' + String.fromCharCode(244) + 'le'}</span><input value="Administrateur" readOnly/></label><div className="form-actions wide"><button className="button button-primary">Enregistrer le profil</button></div></form></div></section>;
}

function ChangePassword({ onSubmit }) {
  return <section className="panel settings-panel"><h2>Changer le mot de passe</h2><form className="password-change-form" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const body = Object.fromEntries(new FormData(form)); onSubmit(body).then(() => form.reset()); }}><label>Mot de passe actuel<input name="current_password" type="password" autoComplete="current-password" required /></label><label>Nouveau mot de passe<input name="password" type="password" minLength="8" autoComplete="new-password" required /></label><label>Confirmer le nouveau mot de passe<input name="password_confirmation" type="password" minLength="8" autoComplete="new-password" required /></label><button className="button button-primary">Mettre à jour</button></form></section>;
}function LegalInfoPage({ type, onBack }) {
  const privacy = type === 'legal-privacy';
  return <main className="public-catalog page-wrap legal-page"><span className="eyebrow">INFORMATIONS WORKUP</span><h1>{privacy ? 'Confidentialité' : 'Conditions d’utilisation'}</h1>{privacy ? <><p>WorkUp utilise les informations du compte pour gérer le profil, les candidatures et les échanges liés au recrutement.</p><p>Les données de démonstration sont fictives. Les CV sont accessibles uniquement à leur propriétaire et aux recruteurs des offres concernées.</p><p>Pour toute question sur vos données, écrivez à <a href="mailto:contact@injob.ma">contact@injob.ma</a>.</p></> : <><p>WorkUp permet aux visiteurs de consulter les offres et les entreprises. Un compte est requis pour candidater ou publier des offres.</p><p>Les comptes et contenus signalés comme démonstration sont fictifs et destinés à un usage local de présentation.</p><p>Les utilisateurs restent responsables des informations qu’ils publient et des fichiers qu’ils transmettent.</p></>}</main>;
}

function PublicOfferFilters({ query, setQuery, city, setCity, kind, setKind, total, onSubmit }) {
  return <form className="public-offer-filters" onSubmit={onSubmit}><label><Search size={18}/><input aria-label="Rechercher un métier ou une compétence" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Métier, compétence ou entreprise"/></label><label><MapPin size={17}/><input aria-label="Filtrer par ville" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Toutes les villes"/></label><select aria-label="Type d’opportunité" value={kind} onChange={(e) => setKind(e.target.value)}><option value="tous">Tous les types</option><option value="stage">Stages</option><option value="emploi">Emplois</option></select><span>{total} offre(s)</span><button className="button button-primary filter-submit" type="submit">Rechercher</button></form>;
}

function CompaniesPage({ companies, onOpen }) {
  const [query, setQuery] = useState('');
  const results = companies.filter((company) => `${company.name} ${company.company_profile?.sector || ''} ${company.company_profile?.city || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="public-catalog page-wrap"><PageTitle eyebrow="ENTREPRISES AU MAROC" title="Découvrez les équipes" text="Explorez les entreprises et leurs opportunités, sans créer de compte."/><label className="catalog-search"><Search size={19}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Entreprise, secteur ou ville" aria-label="Rechercher une entreprise"/></label><div className="company-directory">{results.length ? results.map((company, index) => <button className="company-directory-card" key={company.id} onClick={() => onOpen(company)}><span className="company-cover" style={{ backgroundImage: `linear-gradient(0deg,rgba(25,22,38,.2),transparent),url(https://images.unsplash.com/${['photo-1497366754035-f200968a6e72','photo-1497366811353-6870744d04b2','photo-1521737711867-e3b97375f902','photo-1497366216548-37526070297c'][index % 4]}?auto=format&fit=crop&w=900&q=78)` }}/><span className="company-directory-logo">{company.company_profile?.logo_url ? <img src={company.company_profile.logo_url} alt=""/> : <Building2 size={24}/>}</span><span className="company-directory-copy"><b>{company.company_profile?.company_name || company.name}</b><small>{company.company_profile?.sector || 'Entreprise partenaire'} · {company.company_profile?.city || 'Maroc'}</small><span>{company.offres_count || 0} offre(s) active(s)</span></span><span className="button button-outline">Voir le profil <ArrowRight size={15}/></span></button>) : <Empty title="Aucune entreprise trouvée" text="Essayez un autre nom, secteur ou ville."/>}</div></main>;
}

function CompanyDetailsPage({ company, onOffer, onBack }) {
  if (!company) return <main className="page-wrap"><Empty title="Entreprise introuvable" text="Cette fiche n’est pas disponible."/></main>;
  const profile = company.company_profile || {};
  const cover = profile.cover_url || `https://images.unsplash.com/${['photo-1497366754035-f200968a6e72','photo-1497366811353-6870744d04b2','photo-1521737711867-e3b97375f902'][company.id % 3]}?auto=format&fit=crop&w=1500&q=82`;
  return <main className="public-catalog page-wrap"><section className="company-profile-hero"><img className="company-profile-cover" src={cover} alt={`Environnement professionnel, ${profile.company_name || company.name}`} onError={(e) => { e.currentTarget.style.display = 'none'; }}/><div className="company-profile-heading"><span className="company-profile-logo">{profile.logo_url ? <img src={profile.logo_url} alt={`Logo de démonstration ${company.name}`}/> : <Building2 size={28}/>}</span><div><h1>{profile.company_name || company.name}</h1><p>{profile.sector || 'Entreprise partenaire'}{profile.city ? ` · ${profile.city}` : ''}</p></div><a className="button button-outline" href={profile.website || '#'} onClick={(e) => { if (!profile.website) e.preventDefault(); }} target={profile.website ? '_blank' : undefined} rel="noreferrer">{profile.website ? 'Visiter le site' : 'Site non renseigné'}</a></div><p className="company-profile-description">{profile.description || 'Cette entreprise partage ses opportunités sur WorkUp.'}</p></section><section className="company-opportunities"><div className="section-heading"><div><span className="eyebrow">OPPORTUNITÉS</span><h2>Les offres de cette entreprise</h2></div><span>{company.offres?.length || 0} offre(s)</span></div>{company.offres?.length ? <div className="offer-grid">{company.offres.map((offer) => <OfferCard key={offer.id} offer={{ ...offer, entreprise: { name: company.name } }} onDetail={() => onOffer(offer)} onApply={() => onOffer(offer)} publicView/>)}</div> : <Empty title="Aucune offre active pour le moment" text="Vous pouvez revenir consulter cette page plus tard."/>}</section></main>;
}

function OfferDetailsPage({ offer, user, onApply, onCompany, onBack }) {
  if (!offer) return <main className="page-wrap"><Empty title="Offre introuvable" text="Retournez au catalogue pour choisir une opportunité."/></main>;
  return <main className="public-catalog page-wrap"><article className="offer-detail-card"><div className="offer-detail-cover">{offerImageFor(offer) && <img src={offerImageFor(offer)} alt={`Illustration pour ${offer.titre}`} onError={(e) => { e.currentTarget.style.display = 'none'; }}/>}<span className={`type-tag ${offer.type}`}>{offer.type === 'stage' ? 'Stage' : 'Emploi'}</span></div><div className="offer-detail-content"><div className="offer-detail-company"><span className="company-directory-logo">{offer.entreprise?.company_profile?.logo_url ? <img src={offer.entreprise.company_profile.logo_url} alt=""/> : <Building2 size={21}/>}</span><button onClick={() => offer.entreprise && onCompany(offer.entreprise)}>{offer.entreprise?.name || 'Entreprise'}</button></div><h1>{offer.titre}</h1><p className="offer-detail-meta">{offer.ville}{offer.duree ? ` · ${offer.duree}` : ''}{offer.mode_travail ? ` · ${offer.mode_travail}` : ''}</p><div className="offer-detail-description"><h2>À propos de l’offre</h2><p>{offer.description}</p></div>{offer.competences && <section className="offer-skills"><h2>Compétences recherchées</h2><p>{offer.competences}</p></section>}<dl className="offer-facts"><div><dt>Type</dt><dd>{offer.type === 'stage' ? 'Stage' : 'Emploi'}</dd></div><div><dt>Localisation</dt><dd>{offer.ville}</dd></div><div><dt>Durée</dt><dd>{offer.duree || 'À préciser'}</dd></div><div><dt>Date limite</dt><dd>{fmtDate(offer.date_limite)}</dd></div></dl><div className="offer-detail-actions"><button className="button button-primary" onClick={() => onApply(offer)}>Postuler à cette offre <ArrowRight size={16}/></button><span>La consultation est ouverte à tous. Un compte étudiant est nécessaire pour candidater.</span></div></div></article></main>;
}

function AdminStatistics({ admin }) {
  const stats = admin?.stats || {};
  const monthly = admin?.charts?.monthly || [];
  const categories = (admin?.charts?.categories || []).filter((category) => Number(category.total) > 0);
  const colors = ['#8055df', '#a27be8', '#5bc9ae', '#f2a844', '#e56578', '#8055df', '#37a8a0', '#a2a8c0'];
  const maxApplications = Math.max(1, ...monthly.map((row) => Number(row.candidatures || 0)));
  const maxOffers = Math.max(1, ...monthly.map((row) => Number(row.offres || 0)));
  const pointFor = (value, index, max) => `${24 + (index * 552 / Math.max(1, monthly.length - 1))},${160 - Number(value || 0) / max * 132}`;
  const totalCategories = categories.reduce((sum, category) => sum + Number(category.total), 0);
  let offset = 0;
  const donutStops = categories.map((category, index) => {
    const from = offset;
    offset += Number(category.total) / Math.max(1, totalCategories) * 100;
    return `${colors[index % colors.length]} ${from}% ${offset}%`;
  }).join(', ');
  const cards = [
    ['Utilisateurs inscrits', stats.utilisateurs, Users],
    ['Offres actives', stats.offres_actives, BriefcaseBusiness],
    ['Candidats', stats.etudiants, GraduationCap],
    ['Recruteurs', stats.entreprises, Building2],
  ];
  return <><PageTitle eyebrow="ADMINISTRATION" title="Statistiques" text="Indicateurs clés et performance de la plateforme WorkUp."/><div className="admin-statistics-grid">{cards.map(([label, value, Icon]) => <article className="admin-stat-card" key={label}><span className="admin-stat-icon"><Icon size={19}/></span><div><strong>{Number(value || 0).toLocaleString('fr-FR')}</strong><span>{label}</span></div></article>)}</div><section className="admin-charts-grid">
    <article className="panel admin-chart-card"><h2>Candidatures par mois</h2>{monthly.length ? <div className="admin-svg-chart"><svg viewBox="0 0 600 205" role="img" aria-label="Nombre réel de candidatures par mois">{[0,1,2,3,4].map((tick) => { const y = 166 - tick * 33; return <g key={tick}><line x1="28" y1={y} x2="590" y2={y} className="chart-grid-line"/><text x="12" y={y + 4} className="chart-axis-label">{Math.round(maxApplications * tick / 4)}</text></g>; })}{monthly.map((row, index) => { const width = Math.min(30, 520 / monthly.length); const x = 32 + index * (548 / monthly.length); const height = Number(row.candidatures || 0) / maxApplications * 132; return <g key={row.key}><rect x={x} y={166 - height} width={width} height={height} rx="4" className="chart-bar-purple"/><text x={x + width / 2} y="190" textAnchor="middle" className="chart-month-label">{row.label}</text></g>; })}</svg></div> : <Empty title="Aucune donnée disponible" text="Les candidatures par mois s’afficheront ici."/>}</article>
    <article className="panel admin-chart-card"><h2>Répartition par catégorie</h2>{categories.length ? <div className="admin-donut-layout"><div className="admin-donut" style={{ background: `conic-gradient(${donutStops})` }}><span/></div><ul>{categories.slice(0, 8).map((category, index) => <li key={category.name}><i style={{ background: colors[index % colors.length] }}/>{category.name}<b>{category.total}</b></li>)}</ul></div> : <Empty title="Aucune offre catégorisée" text="La répartition apparaîtra après la publication des offres."/>}</article>
    <article className="panel admin-chart-card"><h2>Évolution des inscriptions</h2>{monthly.length ? <><div className="admin-svg-chart"><svg viewBox="0 0 600 205" role="img" aria-label="Inscriptions mensuelles des candidats et recruteurs">{[0,1,2,3,4].map((tick) => { const y = 166 - tick * 33; return <g key={tick}><line x1="28" y1={y} x2="590" y2={y} className="chart-grid-line"/><text x="12" y={y + 4} className="chart-axis-label">{tick}</text></g>; })}{['candidats','recruteurs'].map((key, lineIndex) => <g key={key}><polyline points={monthly.map((row,index) => pointFor(row[key],index,Math.max(1,...monthly.flatMap((month) => [Number(month.candidats || 0),Number(month.recruteurs || 0)])))).join(' ')} className={lineIndex ? 'chart-line-green' : 'chart-line-purple'}/>{monthly.map((row,index) => { const [cx,cy]=pointFor(row[key],index,Math.max(1,...monthly.flatMap((month) => [Number(month.candidats || 0),Number(month.recruteurs || 0)]) )).split(','); return <circle key={row.key} cx={cx} cy={cy} r="2.5" className={lineIndex ? 'chart-point-green' : 'chart-point-purple'}/>; })}</g>)}{monthly.map((row,index) => <text key={row.key} x={24 + index * (552 / Math.max(1,monthly.length - 1))} y="190" textAnchor="middle" className="chart-month-label">{row.label}</text>)}</svg></div><div className="admin-chart-legend"><span><i className="chart-point-purple"/> Candidats</span><span><i className="chart-point-green"/> Recruteurs</span></div></> : <Empty title="Aucune donnée disponible" text="Les inscriptions mensuelles s’afficheront ici."/>}</article>
    <article className="panel admin-chart-card"><h2>Offres publiées par mois</h2>{monthly.length ? <div className="admin-svg-chart"><svg viewBox="0 0 600 205" role="img" aria-label="Nombre réel d’offres publiées par mois">{[0,1,2,3,4].map((tick) => { const y = 166 - tick * 33; return <g key={tick}><line x1="28" y1={y} x2="590" y2={y} className="chart-grid-line"/><text x="12" y={y + 4} className="chart-axis-label">{Math.round(maxOffers * tick / 4)}</text></g>; })}{monthly.map((row,index) => { const width = Math.min(30,520/monthly.length); const x=32+index*(548/monthly.length); const height=Number(row.offres || 0)/maxOffers*132; return <g key={row.key}><rect x={x} y={166-height} width={width} height={height} rx="4" className="chart-bar-green"/><text x={x+width/2} y="190" textAnchor="middle" className="chart-month-label">{row.label}</text></g>; })}</svg></div> : <Empty title="Aucune donnée disponible" text="Les publications mensuelles s’afficheront ici."/>}</article>
  </section></>;
}

function AdminUsers({ admin, onStatus }) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('tous');
  const visible = admin.users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()) && (role === 'tous' || u.role === role));
  return <><PageTitle eyebrow="ADMINISTRATION" title="Gestion des utilisateurs" text="Supervisez les comptes candidats, recruteurs et administrateurs."/><div className="admin-table-tools"><label><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher par nom ou e-mail"/></label><select aria-label="Filtrer par rôle" value={role} onChange={(event) => setRole(event.target.value)}><option value="tous">Tous les rôles</option><option value="etudiant">Étudiants</option><option value="entreprise">Recruteurs</option><option value="admin">Administrateurs</option></select></div><div className="table-wrap"><table><thead><tr><th>Utilisateur</th><th>Adresse e-mail</th><th>Rôle</th><th>Inscription</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{visible.map((u) => <tr key={u.id}><td><span className="table-person"><span className="user-avatar small">{u.name.slice(0, 1)}</span>{u.name}</span></td><td>{u.email}</td><td><span className="role-chip">{roleName(u.role)}</span></td><td>{fmtDate(u.created_at)}</td><td><StatusBadge status={u.status === 'active' ? 'Actif' : 'Suspendu'}/></td><td>{u.role !== 'admin' && <button className="table-action" onClick={() => onStatus(u, u.status === 'active' ? 'suspended' : 'active')}>{u.status === 'active' ? 'Suspendre' : 'Réactiver'}</button>}</td></tr>)}{visible.length === 0 && <tr><td colSpan="6">Aucun compte ne correspond à la recherche.</td></tr>}</tbody></table></div></>;
}
function AdminOffers({ admin, query = '', onDelete, onUpdate }) {
  const [editing, setEditing] = useState(null);
  const rows = (admin.offres || []).filter((offer) => `${offer.titre} ${offer.entreprise?.name || ''} ${offer.ville}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageTitle eyebrow="ADMINISTRATION" title="Offres d’emploi" text="Vérifiez et modérez les annonces publiées."/><div className="table-wrap"><table><thead><tr><th>Offre</th><th>Entreprise</th><th>Ville</th><th>Type</th><th>Statut</th><th>Actions</th></tr></thead><tbody>{rows.map((offer) => <tr key={offer.id}><td><b>{offer.titre}</b></td><td>{offer.entreprise?.name}</td><td>{offer.ville}</td><td>{offer.type}</td><td><StatusBadge status={offer.statut}/></td><td className="admin-action-cell"><button className="table-action" onClick={() => setEditing(offer)}>Modifier</button><button className="table-action danger" onClick={() => window.confirm('Supprimer cette offre ?') && onDelete(offer)}>Supprimer</button></td></tr>)}</tbody></table></div>{editing && <div className="modal-backdrop" onClick={() => setEditing(null)}><form className="modal-card admin-edit-offer" onClick={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); onUpdate(editing, Object.fromEntries(new FormData(event.currentTarget))); setEditing(null); }}><button type="button" className="modal-close" onClick={() => setEditing(null)}><X size={18}/></button><h2>Modifier l’offre</h2><label>Intitulé<input name="titre" defaultValue={editing.titre} required maxLength="150"/></label><label>Ville<input name="ville" defaultValue={editing.ville} required maxLength="80"/></label><label>Statut<select name="statut" defaultValue={editing.statut}><option value="active">Active</option><option value="pause">En pause</option><option value="cloturee">Clôturée</option></select></label><div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Annuler</button><button className="button button-primary">Enregistrer</button></div></form></div>}</>;
}
function AdminApplications() {
  const [items, setItems] = useState([]); const [error, setError] = useState('');
  useEffect(() => { api('admin/candidatures').then(setItems).catch((issue) => setError(issue.message)); }, []);
  return <><PageTitle eyebrow="ADMINISTRATION" title="Candidatures" text="Consultez les dossiers transmis sur la plateforme."/>{error && <div className="toast" role="alert">{error}</div>}<div className="table-wrap"><table><thead><tr><th>Candidat</th><th>Offre</th><th>Entreprise</th><th>État</th><th>Envoyée le</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.etudiant?.name || 'Candidat'}</td><td>{item.offre?.titre || 'Offre supprimée'}</td><td>{item.offre?.entreprise?.name || 'Entreprise'}</td><td><StatusBadge status={item.statut}/></td><td>{fmtDate(item.created_at)}</td></tr>)}{!error && !items.length && <tr><td colSpan="5">Aucune candidature enregistrée.</td></tr>}</tbody></table></div></>;
}
function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [feedback, setFeedback] = useState('');
  const refresh = () => api('admin/categories').then(setCategories).catch((e) => setFeedback(e.message));
  useEffect(() => { refresh(); }, []);
  const slugify = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const save = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    fields.slug = slugify(fields.slug || fields.name);
    fields.is_active = true;
    try {
      await api(editing ? 'admin/categories/' + editing.id : 'admin/categories', { method: editing ? 'PUT' : 'POST', body: fields });
      setEditing(null); setFeedback('Catégorie enregistrée.'); refresh();
    } catch (error) { setFeedback(error.message); }
  };
  return <><PageTitle eyebrow="RÉFÉRENTIEL" title="Catégories" text="Organisez les domaines associés aux opportunités."/><div className="admin-category-layout"><form className="panel category-admin-form" onSubmit={save}><h2>{editing ? 'Modifier la catégorie' : 'Ajouter une catégorie'}</h2><label>Nom<input name="name" required defaultValue={editing?.name || ''} key={'name-' + (editing?.id || 'new')}/></label><label>Slug<input name="slug" placeholder="Généré depuis le nom si vide" defaultValue={editing?.slug || ''} key={'slug-' + (editing?.id || 'new')}/></label><label>Description<textarea name="description" rows="3" defaultValue={editing?.description || ''} key={'desc-' + (editing?.id || 'new')}/></label><button className="button button-primary">{editing ? 'Enregistrer les modifications' : 'Créer la catégorie'} <ArrowRight size={14}/></button>{feedback && <small>{feedback}</small>}</form><div className="category-admin-list">{categories.map((category) => <article className="panel category-admin-row" key={category.id}><span className="category-symbol">{category.name.slice(0,1)}</span><div><b>{category.name}</b><small>{category.offres_count} offre(s) · {category.slug}</small></div><button className="table-action" onClick={() => setEditing(category)}>Modifier</button><button className="table-action danger" onClick={() => window.confirm('Supprimer cette catégorie ?') && api('admin/categories/' + category.id, { method: 'DELETE' }).then(refresh).catch((e) => setFeedback(e.message))}>Supprimer</button></article>)}</div></div></>;
}

function AdminReports() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('admin/signalements').then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const update = async (item, status) => {
    try { await api('admin/signalements/' + item.id, { method: 'PATCH', body: { status } }); load(); }
    catch (e) { setError(e.message); }
  };
  return <><PageTitle eyebrow="MODÉRATION" title="Signalements" text="Examinez les alertes et documentez leur traitement."/><div className="report-list">{items.length ? items.map((item) => <article className="panel report-card" key={item.id}><div><span className="eyebrow">SIGNALEMENT #{item.id}</span><h3>{item.offre?.titre || 'Offre supprimée'}</h3><p>{item.reason}</p>{item.details && <small>{item.details}</small>}<small>Déposé par {item.reporter?.name} · {fmtDate(item.created_at)}</small></div><div className="report-actions"><StatusBadge status={item.status === 'resolved' ? 'Acceptée' : item.status === 'in_review' ? 'En examen' : 'En attente'}/><button className="button button-outline" onClick={() => update(item, item.status === 'resolved' ? 'open' : 'in_review')}>{item.status === 'resolved' ? 'Rouvrir' : 'Prendre en charge'}</button><button className="button button-secondary" onClick={() => update(item, 'resolved')}>Marquer traité</button></div></article>) : <Empty title="Aucun signalement en attente" text="Les signalements transmis par les utilisateurs apparaîtront ici."/>}</div>{error && <div className="toast">{error}</div>}</>;
}
