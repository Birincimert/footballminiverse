/**
 * Comprehensive Canonical Country Catalog & Resolver
 * Authoritative ISO-3166 & Football Federation Country Registry with Flag Emojis
 */

export interface CanonicalCountryInfo {
  id: string;
  name: string;
  code: string;
  flagEmoji: string;
  continent?: string;
  subContinent?: string;
}

/**
 * Converts a 2-letter ISO country code to its Unicode regional indicator flag emoji
 */
export function isoCodeToFlagEmoji(iso2: string): string {
  if (!iso2 || iso2.length < 2) return "🌐";
  const upper = iso2.toUpperCase();
  if (upper === "XX" || upper === "GL") return "🌐";
  if (upper === "GB-ENG" || upper === "EN") return "🏴󠁧󠁢󠁥󠁮󠁧󠁿";
  if (upper === "GB-WLS" || upper === "WA" || upper === "WL") return "🏴󠁧󠁢󠁷󠁬󠁳󠁿";
  if (upper === "GB-SCT" || upper === "SC") return "🏴󠁧󠁢󠁳󠁣󠁴󠁿";
  if (upper === "GB-NIR" || upper === "NIR") return "🇬🇧";

  if (upper.length === 2 && upper >= "AA" && upper <= "ZZ") {
    const codePoints = [
      0x1f1e6 + upper.charCodeAt(0) - 65,
      0x1f1e6 + upper.charCodeAt(1) - 65,
    ];
    return String.fromCodePoint(...codePoints);
  }
  return "🌐";
}

export const CANONICAL_COUNTRIES: CanonicalCountryInfo[] = [
  // Europe (UEFA)
  { id: "albania", name: "Albania", code: "AL", flagEmoji: "🇦🇱", continent: "Europe" },
  { id: "andorra", name: "Andorra", code: "AD", flagEmoji: "🇦🇩", continent: "Europe" },
  { id: "armenia", name: "Armenia", code: "AM", flagEmoji: "🇦🇲", continent: "Europe" },
  { id: "austria", name: "Austria", code: "AT", flagEmoji: "🇦🇹", continent: "Europe" },
  { id: "azerbaijan", name: "Azerbaijan", code: "AZ", flagEmoji: "🇦🇿", continent: "Europe" },
  { id: "belarus", name: "Belarus", code: "BY", flagEmoji: "🇧🇾", continent: "Europe" },
  { id: "belgium", name: "Belgium", code: "BE", flagEmoji: "🇧🇪", continent: "Europe" },
  { id: "bosnia-herzegovina", name: "Bosnia-Herzegovina", code: "BA", flagEmoji: "🇧🇦", continent: "Europe" },
  { id: "bulgaria", name: "Bulgaria", code: "BG", flagEmoji: "🇧🇬", continent: "Europe" },
  { id: "croatia", name: "Croatia", code: "HR", flagEmoji: "🇭🇷", continent: "Europe" },
  { id: "cyprus", name: "Cyprus", code: "CY", flagEmoji: "🇨🇾", continent: "Europe" },
  { id: "czech-republic", name: "Czech Republic", code: "CZ", flagEmoji: "🇨🇿", continent: "Europe" },
  { id: "denmark", name: "Denmark", code: "DK", flagEmoji: "🇩🇰", continent: "Europe" },
  { id: "england", name: "England", code: "GB-ENG", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", continent: "Europe" },
  { id: "estonia", name: "Estonia", code: "EE", flagEmoji: "🇪🇪", continent: "Europe" },
  { id: "faroe-islands", name: "Faroe Islands", code: "FO", flagEmoji: "🇫🇴", continent: "Europe" },
  { id: "finland", name: "Finland", code: "FI", flagEmoji: "🇫🇮", continent: "Europe" },
  { id: "france", name: "France", code: "FR", flagEmoji: "🇫🇷", continent: "Europe" },
  { id: "georgia", name: "Georgia", code: "GE", flagEmoji: "🇬🇪", continent: "Europe" },
  { id: "germany", name: "Germany", code: "DE", flagEmoji: "🇩🇪", continent: "Europe" },
  { id: "gibraltar", name: "Gibraltar", code: "GI", flagEmoji: "🇬🇮", continent: "Europe" },
  { id: "greece", name: "Greece", code: "GR", flagEmoji: "🇬🇷", continent: "Europe" },
  { id: "hungary", name: "Hungary", code: "HU", flagEmoji: "🇭🇺", continent: "Europe" },
  { id: "iceland", name: "Iceland", code: "IS", flagEmoji: "🇮🇸", continent: "Europe" },
  { id: "ireland", name: "Ireland", code: "IE", flagEmoji: "🇮🇪", continent: "Europe" },
  { id: "israel", name: "Israel", code: "IL", flagEmoji: "🇮🇱", continent: "Europe" },
  { id: "italy", name: "Italy", code: "IT", flagEmoji: "🇮🇹", continent: "Europe" },
  { id: "kazakhstan", name: "Kazakhstan", code: "KZ", flagEmoji: "🇰🇿", continent: "Europe" },
  { id: "kosovo", name: "Kosovo", code: "XK", flagEmoji: "🇽🇰", continent: "Europe" },
  { id: "latvia", name: "Latvia", code: "LV", flagEmoji: "🇱🇻", continent: "Europe" },
  { id: "liechtenstein", name: "Liechtenstein", code: "LI", flagEmoji: "🇱🇮", continent: "Europe" },
  { id: "lithuania", name: "Lithuania", code: "LT", flagEmoji: "🇱🇹", continent: "Europe" },
  { id: "luxembourg", name: "Luxembourg", code: "LU", flagEmoji: "🇱🇺", continent: "Europe" },
  { id: "malta", name: "Malta", code: "MT", flagEmoji: "🇲🇹", continent: "Europe" },
  { id: "moldova", name: "Moldova", code: "MD", flagEmoji: "🇲🇩", continent: "Europe" },
  { id: "monaco", name: "Monaco", code: "MC", flagEmoji: "🇲🇨", continent: "Europe" },
  { id: "montenegro", name: "Montenegro", code: "ME", flagEmoji: "🇲🇪", continent: "Europe" },
  { id: "netherlands", name: "Netherlands", code: "NL", flagEmoji: "🇳🇱", continent: "Europe" },
  { id: "north-macedonia", name: "North Macedonia", code: "MK", flagEmoji: "🇲🇰", continent: "Europe" },
  { id: "northern-ireland", name: "Northern Ireland", code: "GB-NIR", flagEmoji: "🇬🇧", continent: "Europe" },
  { id: "norway", name: "Norway", code: "NO", flagEmoji: "🇳🇴", continent: "Europe" },
  { id: "poland", name: "Poland", code: "PL", flagEmoji: "🇵🇱", continent: "Europe" },
  { id: "portugal", name: "Portugal", code: "PT", flagEmoji: "🇵🇹", continent: "Europe" },
  { id: "romania", name: "Romania", code: "RO", flagEmoji: "🇷🇴", continent: "Europe" },
  { id: "russia", name: "Russia", code: "RU", flagEmoji: "🇷🇺", continent: "Europe" },
  { id: "san-marino", name: "San Marino", code: "SM", flagEmoji: "🇸🇲", continent: "Europe" },
  { id: "scotland", name: "Scotland", code: "GB-SCT", flagEmoji: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", continent: "Europe" },
  { id: "serbia", name: "Serbia", code: "RS", flagEmoji: "🇷🇸", continent: "Europe" },
  { id: "slovakia", name: "Slovakia", code: "SK", flagEmoji: "🇸🇰", continent: "Europe" },
  { id: "slovenia", name: "Slovenia", code: "SI", flagEmoji: "🇸🇮", continent: "Europe" },
  { id: "spain", name: "Spain", code: "ES", flagEmoji: "🇪🇸", continent: "Europe" },
  { id: "sweden", name: "Sweden", code: "SE", flagEmoji: "🇸🇪", continent: "Europe" },
  { id: "switzerland", name: "Switzerland", code: "CH", flagEmoji: "🇨🇭", continent: "Europe" },
  { id: "turkey", name: "Turkey", code: "TR", flagEmoji: "🇹🇷", continent: "Europe" },
  { id: "ukraine", name: "Ukraine", code: "UA", flagEmoji: "🇺🇦", continent: "Europe" },
  { id: "wales", name: "Wales", code: "GB-WLS", flagEmoji: "🏴󠁧󠁢󠁷󠁬󠁳󠁿", continent: "Europe" },

  // South America (CONMEBOL)
  { id: "argentina", name: "Argentina", code: "AR", flagEmoji: "🇦🇷", continent: "South America" },
  { id: "bolivia", name: "Bolivia", code: "BO", flagEmoji: "🇧🇴", continent: "South America" },
  { id: "brazil", name: "Brazil", code: "BR", flagEmoji: "🇧🇷", continent: "South America" },
  { id: "chile", name: "Chile", code: "CL", flagEmoji: "🇨🇱", continent: "South America" },
  { id: "colombia", name: "Colombia", code: "CO", flagEmoji: "🇨🇴", continent: "South America" },
  { id: "ecuador", name: "Ecuador", code: "EC", flagEmoji: "🇪🇨", continent: "South America" },
  { id: "paraguay", name: "Paraguay", code: "PY", flagEmoji: "🇵🇾", continent: "South America" },
  { id: "peru", name: "Peru", code: "PE", flagEmoji: "🇵🇪", continent: "South America" },
  { id: "uruguay", name: "Uruguay", code: "UY", flagEmoji: "🇺🇾", continent: "South America" },
  { id: "venezuela", name: "Venezuela", code: "VE", flagEmoji: "🇻🇪", continent: "South America" },

  // North & Central America (CONCACAF)
  { id: "antigua-and-barbuda", name: "Antigua and Barbuda", code: "AG", flagEmoji: "🇦🇬", continent: "North America" },
  { id: "aruba", name: "Aruba", code: "AW", flagEmoji: "🇦🇼", continent: "North America" },
  { id: "bahamas", name: "Bahamas", code: "BS", flagEmoji: "🇧🇸", continent: "North America" },
  { id: "barbados", name: "Barbados", code: "BB", flagEmoji: "🇧🇧", continent: "North America" },
  { id: "belize", name: "Belize", code: "BZ", flagEmoji: "🇧🇿", continent: "North America" },
  { id: "bermuda", name: "Bermuda", code: "BM", flagEmoji: "🇧🇲", continent: "North America" },
  { id: "bonaire", name: "Bonaire", code: "BQ", flagEmoji: "🇧🇶", continent: "North America" },
  { id: "canada", name: "Canada", code: "CA", flagEmoji: "🇨🇦", continent: "North America" },
  { id: "costa-rica", name: "Costa Rica", code: "CR", flagEmoji: "🇨🇷", continent: "North America" },
  { id: "cuba", name: "Cuba", code: "CU", flagEmoji: "🇨🇺", continent: "North America" },
  { id: "curacao", name: "Curacao", code: "CW", flagEmoji: "🇨🇼", continent: "North America" },
  { id: "dominica", name: "Dominica", code: "DM", flagEmoji: "🇩🇲", continent: "North America" },
  { id: "dominican-republic", name: "Dominican Republic", code: "DO", flagEmoji: "🇩🇴", continent: "North America" },
  { id: "el-salvador", name: "El Salvador", code: "SV", flagEmoji: "🇸🇻", continent: "North America" },
  { id: "french-guiana", name: "French Guiana", code: "GF", flagEmoji: "🇬🇫", continent: "North America" },
  { id: "grenada", name: "Grenada", code: "GD", flagEmoji: "🇬🇩", continent: "North America" },
  { id: "guadeloupe", name: "Guadeloupe", code: "GP", flagEmoji: "🇬🇵", continent: "North America" },
  { id: "guatemala", name: "Guatemala", code: "GT", flagEmoji: "🇬🇹", continent: "North America" },
  { id: "guyana", name: "Guyana", code: "GY", flagEmoji: "🇬🇾", continent: "North America" },
  { id: "haiti", name: "Haiti", code: "HT", flagEmoji: "🇭🇹", continent: "North America" },
  { id: "honduras", name: "Honduras", code: "HN", flagEmoji: "🇭🇳", continent: "North America" },
  { id: "jamaica", name: "Jamaica", code: "JM", flagEmoji: "🇯🇲", continent: "North America" },
  { id: "martinique", name: "Martinique", code: "MQ", flagEmoji: "🇲🇶", continent: "North America" },
  { id: "mexico", name: "Mexico", code: "MX", flagEmoji: "🇲🇽", continent: "North America" },
  { id: "nicaragua", name: "Nicaragua", code: "NI", flagEmoji: "🇳🇮", continent: "North America" },
  { id: "panama", name: "Panama", code: "PA", flagEmoji: "🇵🇦", continent: "North America" },
  { id: "puerto-rico", name: "Puerto Rico", code: "PR", flagEmoji: "🇵🇷", continent: "North America" },
  { id: "saint-kitts-and-nevis", name: "Saint Kitts and Nevis", code: "KN", flagEmoji: "🇰🇳", continent: "North America" },
  { id: "saint-lucia", name: "Saint Lucia", code: "LC", flagEmoji: "🇱🇨", continent: "North America" },
  { id: "saint-martin", name: "Saint-Martin", code: "MF", flagEmoji: "🇲🇫", continent: "North America" },
  { id: "sint-maarten", name: "Sint Maarten", code: "SX", flagEmoji: "🇸🇽", continent: "North America" },
  { id: "suriname", name: "Suriname", code: "SR", flagEmoji: "🇸🇷", continent: "North America" },
  { id: "trinidad-and-tobago", name: "Trinidad and Tobago", code: "TT", flagEmoji: "🇹🇹", continent: "North America" },
  { id: "united-states", name: "United States", code: "US", flagEmoji: "🇺🇸", continent: "North America" },

  // Africa (CAF)
  { id: "algeria", name: "Algeria", code: "DZ", flagEmoji: "🇩🇿", continent: "Africa" },
  { id: "angola", name: "Angola", code: "AO", flagEmoji: "🇦🇴", continent: "Africa" },
  { id: "benin", name: "Benin", code: "BJ", flagEmoji: "🇧🇯", continent: "Africa" },
  { id: "botswana", name: "Botswana", code: "BW", flagEmoji: "🇧🇼", continent: "Africa" },
  { id: "burkina-faso", name: "Burkina Faso", code: "BF", flagEmoji: "🇧🇫", continent: "Africa" },
  { id: "burundi", name: "Burundi", code: "BI", flagEmoji: "🇧🇮", continent: "Africa" },
  { id: "cameroon", name: "Cameroon", code: "CM", flagEmoji: "🇨🇲", continent: "Africa" },
  { id: "cape-verde", name: "Cape Verde", code: "CV", flagEmoji: "🇨🇻", continent: "Africa" },
  { id: "central-african-republic", name: "Central African Republic", code: "CF", flagEmoji: "🇨🇫", continent: "Africa" },
  { id: "chad", name: "Chad", code: "TD", flagEmoji: "🇹🇩", continent: "Africa" },
  { id: "comoros", name: "Comoros", code: "KM", flagEmoji: "🇰🇲", continent: "Africa" },
  { id: "congo", name: "Congo", code: "CG", flagEmoji: "🇨🇬", continent: "Africa" },
  { id: "dr-congo", name: "DR Congo", code: "CD", flagEmoji: "🇨🇩", continent: "Africa" },
  { id: "cote-d-ivoire", name: "Cote d'Ivoire", code: "CI", flagEmoji: "🇨🇮", continent: "Africa" },
  { id: "djibouti", name: "Djibouti", code: "DJ", flagEmoji: "🇩🇯", continent: "Africa" },
  { id: "egypt", name: "Egypt", code: "EG", flagEmoji: "🇪🇬", continent: "Africa" },
  { id: "equatorial-guinea", name: "Equatorial Guinea", code: "GQ", flagEmoji: "🇬🇶", continent: "Africa" },
  { id: "eritrea", name: "Eritrea", code: "ER", flagEmoji: "🇪🇷", continent: "Africa" },
  { id: "eswatini", name: "Eswatini", code: "SZ", flagEmoji: "🇸🇿", continent: "Africa" },
  { id: "ethiopia", name: "Ethiopia", code: "ET", flagEmoji: "🇪🇹", continent: "Africa" },
  { id: "gabon", name: "Gabon", code: "GA", flagEmoji: "🇬🇦", continent: "Africa" },
  { id: "gambia", name: "Gambia", code: "GM", flagEmoji: "🇬🇲", continent: "Africa" },
  { id: "ghana", name: "Ghana", code: "GH", flagEmoji: "🇬🇭", continent: "Africa" },
  { id: "guinea", name: "Guinea", code: "GN", flagEmoji: "🇬🇳", continent: "Africa" },
  { id: "guinea-bissau", name: "Guinea-Bissau", code: "GW", flagEmoji: "🇬🇼", continent: "Africa" },
  { id: "kenya", name: "Kenya", code: "KE", flagEmoji: "🇰🇪", continent: "Africa" },
  { id: "lesotho", name: "Lesotho", code: "LS", flagEmoji: "🇱🇸", continent: "Africa" },
  { id: "liberia", name: "Liberia", code: "LR", flagEmoji: "🇱🇷", continent: "Africa" },
  { id: "libya", name: "Libya", code: "LY", flagEmoji: "🇱🇾", continent: "Africa" },
  { id: "madagascar", name: "Madagascar", code: "MG", flagEmoji: "🇲🇬", continent: "Africa" },
  { id: "malawi", name: "Malawi", code: "MW", flagEmoji: "🇲🇼", continent: "Africa" },
  { id: "mali", name: "Mali", code: "ML", flagEmoji: "🇲🇱", continent: "Africa" },
  { id: "mauritania", name: "Mauritania", code: "MR", flagEmoji: "🇲🇷", continent: "Africa" },
  { id: "mauritius", name: "Mauritius", code: "MU", flagEmoji: "🇲🇺", continent: "Africa" },
  { id: "morocco", name: "Morocco", code: "MA", flagEmoji: "🇲🇦", continent: "Africa" },
  { id: "mozambique", name: "Mozambique", code: "MZ", flagEmoji: "🇲🇿", continent: "Africa" },
  { id: "namibia", name: "Namibia", code: "NA", flagEmoji: "🇳🇦", continent: "Africa" },
  { id: "niger", name: "Niger", code: "NE", flagEmoji: "🇳🇪", continent: "Africa" },
  { id: "nigeria", name: "Nigeria", code: "NG", flagEmoji: "🇳🇬", continent: "Africa" },
  { id: "rwanda", name: "Rwanda", code: "RW", flagEmoji: "🇷🇼", continent: "Africa" },
  { id: "reunion", name: "Réunion", code: "RE", flagEmoji: "🇷🇪", continent: "Africa" },
  { id: "sao-tome-and-principe", name: "Sao Tome and Principe", code: "ST", flagEmoji: "🇸🇹", continent: "Africa" },
  { id: "senegal", name: "Senegal", code: "SN", flagEmoji: "🇸🇳", continent: "Africa" },
  { id: "seychelles", name: "Seychelles", code: "SC", flagEmoji: "🇸🇨", continent: "Africa" },
  { id: "sierra-leone", name: "Sierra Leone", code: "SL", flagEmoji: "🇸🇱", continent: "Africa" },
  { id: "somalia", name: "Somalia", code: "SO", flagEmoji: "🇸🇴", continent: "Africa" },
  { id: "south-africa", name: "South Africa", code: "ZA", flagEmoji: "🇿🇦", continent: "Africa" },
  { id: "south-sudan", name: "South Sudan", code: "SS", flagEmoji: "🇸🇸", continent: "Africa" },
  { id: "sudan", name: "Sudan", code: "SD", flagEmoji: "🇸🇩", continent: "Africa" },
  { id: "tanzania", name: "Tanzania", code: "TZ", flagEmoji: "🇹🇿", continent: "Africa" },
  { id: "togo", name: "Togo", code: "TG", flagEmoji: "🇹🇬", continent: "Africa" },
  { id: "tunisia", name: "Tunisia", code: "TN", flagEmoji: "🇹🇳", continent: "Africa" },
  { id: "uganda", name: "Uganda", code: "UG", flagEmoji: "🇺🇬", continent: "Africa" },
  { id: "zambia", name: "Zambia", code: "ZM", flagEmoji: "🇿🇲", continent: "Africa" },
  { id: "zimbabwe", name: "Zimbabwe", code: "ZW", flagEmoji: "🇿🇼", continent: "Africa" },

  // Asia (AFC)
  { id: "afghanistan", name: "Afghanistan", code: "AF", flagEmoji: "🇦🇫", continent: "Asia" },
  { id: "australia", name: "Australia", code: "AU", flagEmoji: "🇦🇺", continent: "Asia" },
  { id: "bahrain", name: "Bahrain", code: "BH", flagEmoji: "🇧🇭", continent: "Asia" },
  { id: "bangladesh", name: "Bangladesh", code: "BD", flagEmoji: "🇧🇩", continent: "Asia" },
  { id: "bhutan", name: "Bhutan", code: "BT", flagEmoji: "🇧🇹", continent: "Asia" },
  { id: "brunei", name: "Brunei", code: "BN", flagEmoji: "🇧🇳", continent: "Asia" },
  { id: "cambodia", name: "Cambodia", code: "KH", flagEmoji: "🇰🇭", continent: "Asia" },
  { id: "china", name: "China", code: "CN", flagEmoji: "🇨🇳", continent: "Asia" },
  { id: "chinese-taipei", name: "Chinese Taipei", code: "TW", flagEmoji: "🇹🇼", continent: "Asia" },
  { id: "hong-kong", name: "Hong Kong", code: "HK", flagEmoji: "🇭🇰", continent: "Asia" },
  { id: "india", name: "India", code: "IN", flagEmoji: "🇮🇳", continent: "Asia" },
  { id: "indonesia", name: "Indonesia", code: "ID", flagEmoji: "🇮🇩", continent: "Asia" },
  { id: "iran", name: "Iran", code: "IR", flagEmoji: "🇮🇷", continent: "Asia" },
  { id: "iraq", name: "Iraq", code: "IQ", flagEmoji: "🇮🇶", continent: "Asia" },
  { id: "japan", name: "Japan", code: "JP", flagEmoji: "🇯🇵", continent: "Asia" },
  { id: "jordan", name: "Jordan", code: "JO", flagEmoji: "🇯🇴", continent: "Asia" },
  { id: "kuwait", name: "Kuwait", code: "KW", flagEmoji: "🇰🇼", continent: "Asia" },
  { id: "kyrgyzstan", name: "Kyrgyzstan", code: "KG", flagEmoji: "🇰🇬", continent: "Asia" },
  { id: "laos", name: "Laos", code: "LA", flagEmoji: "🇱🇦", continent: "Asia" },
  { id: "lebanon", name: "Lebanon", code: "LB", flagEmoji: "🇱🇧", continent: "Asia" },
  { id: "macau", name: "Macau", code: "MO", flagEmoji: "🇲🇴", continent: "Asia" },
  { id: "malaysia", name: "Malaysia", code: "MY", flagEmoji: "🇲🇾", continent: "Asia" },
  { id: "maldives", name: "Maldives", code: "MV", flagEmoji: "🇲🇻", continent: "Asia" },
  { id: "mongolia", name: "Mongolia", code: "MN", flagEmoji: "🇲🇳", continent: "Asia" },
  { id: "myanmar", name: "Myanmar", code: "MM", flagEmoji: "🇲🇲", continent: "Asia" },
  { id: "nepal", name: "Nepal", code: "NP", flagEmoji: "🇳🇵", continent: "Asia" },
  { id: "north-korea", name: "North Korea", code: "KP", flagEmoji: "🇰🇵", continent: "Asia" },
  { id: "oman", name: "Oman", code: "OM", flagEmoji: "🇴🇲", continent: "Asia" },
  { id: "pakistan", name: "Pakistan", code: "PK", flagEmoji: "🇵🇰", continent: "Asia" },
  { id: "palestine", name: "Palestine", code: "PS", flagEmoji: "🇵🇸", continent: "Asia" },
  { id: "philippines", name: "Philippines", code: "PH", flagEmoji: "🇵🇭", continent: "Asia" },
  { id: "qatar", name: "Qatar", code: "QA", flagEmoji: "🇶🇦", continent: "Asia" },
  { id: "saudi-arabia", name: "Saudi Arabia", code: "SA", flagEmoji: "🇸🇦", continent: "Asia" },
  { id: "singapore", name: "Singapore", code: "SG", flagEmoji: "🇸🇬", continent: "Asia" },
  { id: "south-korea", name: "South Korea", code: "KR", flagEmoji: "🇰🇷", continent: "Asia" },
  { id: "sri-lanka", name: "Sri Lanka", code: "LK", flagEmoji: "🇱🇰", continent: "Asia" },
  { id: "syria", name: "Syria", code: "SY", flagEmoji: "🇸🇾", continent: "Asia" },
  { id: "tajikistan", name: "Tajikistan", code: "TJ", flagEmoji: "🇹🇯", continent: "Asia" },
  { id: "thailand", name: "Thailand", code: "TH", flagEmoji: "🇹🇭", continent: "Asia" },
  { id: "timor-leste", name: "Timor-Leste", code: "TL", flagEmoji: "🇹🇱", continent: "Asia" },
  { id: "turkmenistan", name: "Turkmenistan", code: "TM", flagEmoji: "🇹🇲", continent: "Asia" },
  { id: "united-arab-emirates", name: "United Arab Emirates", code: "AE", flagEmoji: "🇦🇪", continent: "Asia" },
  { id: "uzbekistan", name: "Uzbekistan", code: "UZ", flagEmoji: "🇺🇿", continent: "Asia" },
  { id: "vietnam", name: "Vietnam", code: "VN", flagEmoji: "🇻🇳", continent: "Asia" },
  { id: "yemen", name: "Yemen", code: "YE", flagEmoji: "🇾🇪", continent: "Asia" },

  // Oceania (OFC)
  { id: "fiji", name: "Fiji", code: "FJ", flagEmoji: "🇫🇯", continent: "Oceania" },
  { id: "new-caledonia", name: "New Caledonia", code: "NC", flagEmoji: "🇳🇨", continent: "Oceania" },
  { id: "new-zealand", name: "New Zealand", code: "NZ", flagEmoji: "🇳🇿", continent: "Oceania" },
  { id: "papua-new-guinea", name: "Papua New Guinea", code: "PG", flagEmoji: "🇵🇬", continent: "Oceania" },
  { id: "samoa", name: "Samoa", code: "WS", flagEmoji: "🇼🇸", continent: "Oceania" },
  { id: "solomon-islands", name: "Solomon Islands", code: "SB", flagEmoji: "🇸🇧", continent: "Oceania" },
  { id: "tahiti", name: "Tahiti", code: "PF", flagEmoji: "🇵🇫", continent: "Oceania" },
  { id: "tonga", name: "Tonga", code: "TO", flagEmoji: "🇹🇴", continent: "Oceania" },
  { id: "vanuatu", name: "Vanuatu", code: "VU", flagEmoji: "🇻🇺", continent: "Oceania" },
];

export const COUNTRY_BY_ID = new Map<string, CanonicalCountryInfo>(
  CANONICAL_COUNTRIES.map((c) => [c.id, c])
);

export const COUNTRY_ALIASES: Record<string, string> = {
  "turkiye": "turkey",
  "turkıye": "turkey",
  "usa": "united-states",
  "united-states-of-america": "united-states",
  "czechia": "czech-republic",
  "ivory-coast": "cote-d-ivoire",
  "cote-d-ivoire": "cote-d-ivoire",
  "cote-divoire": "cote-d-ivoire",
  "bosnia-and-herzegovina": "bosnia-herzegovina",
  "the-gambia": "gambia",
  "cabo-verde": "cape-verde",
  "republic-of-ireland": "ireland",
  "korea-south": "south-korea",
  "korea-north": "north-korea",
  "korea": "south-korea",
  "taiwan": "chinese-taipei",
  "hongkong": "hong-kong",
  "uae": "united-arab-emirates",
  "macedonia": "north-macedonia",
  "dr-congo": "dr-congo",
  "democratic-republic-of-the-congo": "dr-congo",
  "brunei-darussalam": "brunei",
  "french-polynesia": "tahiti",
  "swaziland": "eswatini",
  "curacao": "curacao",
};

/**
 * Resolves any raw country string to a canonical country object
 */
export function resolveCanonicalCountry(rawNameOrId: string | null | undefined): CanonicalCountryInfo {
  if (!rawNameOrId) {
    return {
      id: "unknown",
      name: "Unknown Country",
      code: "XX",
      flagEmoji: "🌐",
      continent: "Unknown",
    };
  }

  const trimmed = rawNameOrId.trim();
  const normalized = trimmed
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  if (COUNTRY_BY_ID.has(normalized)) {
    return COUNTRY_BY_ID.get(normalized)!;
  }

  if (COUNTRY_ALIASES[normalized] && COUNTRY_BY_ID.has(COUNTRY_ALIASES[normalized])) {
    return COUNTRY_BY_ID.get(COUNTRY_ALIASES[normalized])!;
  }

  // Fallback slug generation
  const words = trimmed.split(/[\s-_]+/);
  const properName = words
    .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");

  const code = (normalized.slice(0, 2) || "GL").toUpperCase();
  return {
    id: normalized || "unknown",
    name: properName || "Unknown Country",
    code: code.length === 2 ? code : "GL",
    flagEmoji: code.length === 2 ? isoCodeToFlagEmoji(code) : "🌐",
    continent: "Unknown",
  };
}
