import Link from "next/link";
import { IconChat, IconMail, IconPhone, IconPin } from "./icons";

/**
 * Phones only: a fixed bar with the three things a walk-in customer needs, always one tap away.
 */
export default function MobileActions({
  phone,
  whatsapp,
  directions,
}: {
  phone: string;
  whatsapp: string;
  directions: string;
}) {
  const external = directions.startsWith("http");
  return (
    <nav className="m-actions-bar" aria-label="Quick actions">
      {phone ? (
        <a href={`tel:${phone.replace(/\s/g, "")}`}>
          <IconPhone /> <span>Call</span>
        </a>
      ) : (
        <Link href="/contact">
          <IconMail /> <span>Contact</span>
        </Link>
      )}
      <a href={directions} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        <IconPin /> <span>Directions</span>
      </a>
      {whatsapp ? (
        <a className="is-primary" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">
          <IconChat /> <span>WhatsApp</span>
        </a>
      ) : (
        <Link className="is-primary" href="/#rates">
          <span>See rates</span>
        </Link>
      )}
    </nav>
  );
}
