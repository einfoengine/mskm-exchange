import InquiryForm from "@/components/InquiryForm";
import { IconChat, IconClock, IconMail, IconPhone, IconPin } from "@/components/icons";
import { getSettings } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <section className="page-hero">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="container">
          <span className="eyebrow eyebrow-light">Hubungi kami · Contact</span>
          <h1>We&apos;re here to help</h1>
          <p>Questions about rates, large amounts or currencies we carry? Send us a message.</p>
        </div>
      </section>
      <section className="section">
        <div className="container contact-grid">
          <div className="visit-card">
            <h2>Reach us directly</h2>
            <ul className="visit-list">
              {s.address && <li><span className="vi"><IconPin /></span><div><strong>Address</strong><p>{s.address}</p></div></li>}
              {s.openingHours && <li><span className="vi"><IconClock /></span><div><strong>Opening hours</strong><p>{s.openingHours}</p></div></li>}
              {s.phone && (
                <li><span className="vi"><IconPhone /></span><div><strong>Phone</strong><p><a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p></div></li>
              )}
              {s.whatsapp && (
                <li><span className="vi"><IconChat /></span><div><strong>WhatsApp</strong><p><a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener noreferrer">+{s.whatsapp}</a></p></div></li>
              )}
              {s.email && <li><span className="vi"><IconMail /></span><div><strong>Email</strong><p><a href={`mailto:${s.email}`}>{s.email}</a></p></div></li>}
            </ul>
          </div>
          <div className="form-card">
            <h2>Send an inquiry</h2>
            <p className="muted">We usually reply within business hours.</p>
            <InquiryForm />
          </div>
        </div>
      </section>
    </>
  );
}
