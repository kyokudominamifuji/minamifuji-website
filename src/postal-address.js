// 公演データ（schema.org Event）の住所。events.json の venue_ja / venue_en から作る。
// 「県・市」「Aichi・Nagoya」のように住所に書いてある分だけ addressRegion・addressLocality を入れる（推測はしない）。
export function postalAddress(e, en = false, postalCode = "") {
  const [venueName, ...rest] = String((en && e.venue_en) || e.venue_ja || "").split(/\s*·\s*/);
  const street = rest.join(" ").replace(/（[^）]*）|\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  const address = { "@type": "PostalAddress", streetAddress: street || venueName };
  if (street) {
    if (en) {
      const parts = street.split(/\s*,\s*/).filter(Boolean);
      if (parts.length >= 3) {
        address.addressRegion = parts[parts.length - 1];
        address.addressLocality = parts[parts.length - 2];
      }
    } else {
      const m = street.match(/^(東京都|北海道|京都府|大阪府|[^\s都道府県]{2,3}県)([^\s]+?[市郡])/);
      if (m) {
        address.addressRegion = m[1];
        address.addressLocality = m[2];
      }
    }
  }
  if (postalCode) address.postalCode = postalCode;
  address.addressCountry = "JP";
  return { venueName, address };
}
