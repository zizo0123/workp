import { useState } from 'react';
import { ArrowRight, Building2, Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react';

export default function AuthPage({ role, mode, setMode, setRole, onSubmit, busy, feedback, onBack }) {
  const [showPassword, setShowPassword] = useState(false);
  const registering = mode === 'register';

  return <main className="auth-page">
    <div className="auth-layout">
      <div className="auth-story">
        <span className="eyebrow">VOTRE PROCHAINE ÉTAPE</span>
        <h1>Le bon départ<br/>change <span>tout.</span></h1>
        <p>Retrouvez des opportunités, échangez avec les recruteurs et construisez un parcours qui vous ressemble.</p>
        <div className="auth-quote"><ShieldCheck size={18}/><span>Un seul accès. Votre espace s’adapte à votre rôle.</span></div>
      </div>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-tabs" role="tablist" aria-label="Type d’accès">
          <button type="button" role="tab" aria-selected={!registering} className={!registering ? 'active' : ''} onClick={() => setMode('login')}>Connexion</button>
          <button type="button" role="tab" aria-selected={registering} className={registering ? 'active' : ''} onClick={() => setMode('register')}>Inscription</button>
        </div>
        <span className="eyebrow">WORKUP · MAROC</span>
        <h2 id="auth-title">{registering ? 'Créer votre compte' : 'Bienvenue sur WorkUp'}</h2>
        <p>{registering ? 'Choisissez votre espace pour commencer.' : 'Connectez-vous. WorkUp ouvrira automatiquement votre espace.'}</p>
        {feedback && <div className="auth-feedback" role="alert">{feedback}</div>}
        {registering && <div className="auth-role-switch" aria-label="Type de compte">
          <button type="button" className={role === 'etudiant' ? 'chosen' : ''} aria-pressed={role === 'etudiant'} onClick={() => setRole('etudiant')}><GraduationCap size={17}/>Étudiant</button>
          <button type="button" className={role === 'entreprise' ? 'chosen' : ''} aria-pressed={role === 'entreprise'} onClick={() => setRole('entreprise')}><Building2 size={17}/>Recruteur</button>
        </div>}
        <form className="auth-form" onSubmit={onSubmit}>
          {registering && <label>{role === 'entreprise' ? 'Nom de l’entreprise' : 'Nom complet'}<input name="name" required minLength="2" autoComplete="name"/></label>}
          <label>Adresse e-mail<input type="email" name="email" required autoComplete="email" placeholder="nom@exemple.ma"/></label>
          <label>Mot de passe<div className="password-field"><input type={showPassword ? 'text' : 'password'} name="password" required minLength={registering ? 8 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} placeholder={registering ? '8 caractères minimum' : 'Votre mot de passe'}/><button type="button" aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Veuillez patienter…' : registering ? 'Créer mon compte' : 'Se connecter'} <ArrowRight size={16}/></button>
        </form>
        <div className="auth-note"><ShieldCheck size={15}/> Votre espace et vos droits sont déterminés par votre compte.</div>
      </section>
    </div>
  </main>;
}
