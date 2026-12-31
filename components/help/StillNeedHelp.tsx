import Link from "next/link";

/** The closing line on every Help Center page, after brilliant.org/help's "Still need help?". */
export function StillNeedHelp() {
  return <p className="help-still">Still need help? <Link href="/contact">Contact us</Link></p>;
}
