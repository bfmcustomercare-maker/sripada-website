import Link from "next/link";

export default function AdminHomePage() {
  return <main className="learn-admin-page">
    <header className="learn-admin-header">
      <div>
        <span>SRIPADA</span>
        <h1>Admin</h1>
        <p>Manage content for the Sripada learning pages.</p>
      </div>
      <Link href="/">← Back to Sripada</Link>
    </header>
    <section className="learn-admin-card">
      <div className="learn-admin-card-heading">
        <div>
          <span>CONTENT</span>
          <h2>Learn descriptions</h2>
        </div>
      </div>
      <p className="learn-admin-tools-description">Write descriptions for grahas, houses, nakshatras, and their placements.</p>
      <Link className="learn-admin-primary-link" href="/vpcb/learn">Open description editor <span>→</span></Link>
    </section>
    <section className="learn-admin-card admin-home-card">
      <div className="learn-admin-card-heading">
        <div>
          <span>DIRECTORY</span>
          <h2>Celebrity Kundali</h2>
        </div>
      </div>
      <p className="learn-admin-tools-description">Add, edit, or remove celebrity profiles and their birth details.</p>
      <Link className="learn-admin-primary-link" href="/vpcb/celebrities">Manage celebrities <span>→</span></Link>
    </section>
    <section className="learn-admin-card admin-home-card">
      <div className="learn-admin-card-heading"><div><span>CONTENT</span><h2>Yearly Horoscope</h2></div></div>
      <p className="learn-admin-tools-description">Edit the year and Job &amp; Business, Financial, Family, Education, and Health sections for each Rashi.</p>
      <Link className="learn-admin-primary-link" href="/vpcb/yearly-horoscope">Edit yearly horoscope <span>→</span></Link>
    </section>
  </main>;
}
