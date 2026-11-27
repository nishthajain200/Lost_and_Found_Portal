export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="logo big">🔎</div>
        <h2>Lost something?<br />Found something?</h2>
        <p>Connect with people on campus and get belongings back where they belong.</p>
        <ul>
          <li>✔ Smart match suggestions</li>
          <li>✔ Safe, owner-approved claims</li>
          <li>✔ Free and simple</li>
        </ul>
      </aside>
      <section className="auth-form">
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </section>
    </div>
  );
}
