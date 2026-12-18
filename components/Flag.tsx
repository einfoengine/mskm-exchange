import { FLAGS } from "@/lib/flags";
import { flagCode } from "@/lib/currency";

/** Round flag for a currency code. Falls back to a lettered badge when no flag exists. */
export default function Flag({ code, size = 28 }: { code: string; size?: number }) {
  const cc = flagCode(code);
  if (!FLAGS.has(cc)) {
    return (
      <span className="flag flag-fallback" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
        {code.slice(0, 2)}
      </span>
    );
  }
  return (
    <span className="flag" style={{ width: size, height: size }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/flags/${cc}.svg`} alt="" loading="lazy" />
    </span>
  );
}
