import { Brand } from "../../components/AppShell";
import Icon from "../../components/Icons";
import logoMark from "../../assets/logo-mark.png";

// Animated hero on the left side of the auth page (desktop)
export default function AuthHero() {
  const items = [
    { icon: "key", t: "Secured with API keys", d: "A separate key for every project" },
    { icon: "send", t: "Contact form straight to your inbox", d: "Send mail without writing a backend" },
    { icon: "activity", t: "Live usage tracking", d: "See what was sent and what is left" }
  ];
  return (
    <aside className="auth-hero">
      <Brand />
      <div className="hero-art" aria-hidden="true">
        <span className="orbit o1"><i /></span>
        <span className="orbit o2"><i /></span>
        <img className="hero-logo" src={logoMark} alt="Email Sender" draggable="false" />
      </div>
      <h1>Your website's<br /><span className="grad-text">email pipeline</span></h1>
      <ul className="hero-list">
        {items.map((it, i) => (
          <li key={it.t} className="reveal" style={{ "--i": i + 2 }}>
            <span className="hero-ic"><Icon name={it.icon} size={18} /></span>
            <div><b>{it.t}</b><small>{it.d}</small></div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
