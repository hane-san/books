// イギリス英語の検査：米式つづりの候補を [見つけた語, 英式] で返す（警告のみ。固有名詞などの例外は人が見る）
const US_SPELLINGS = [
  [/\bcolor/i, 'colour'], [/\bfavor/i, 'favour'], [/\bhonor/i, 'honour'], [/\bneighbor/i, 'neighbour'],
  [/\bbehavior/i, 'behaviour'], [/\blabor\b/i, 'labour'], [/\bharbor/i, 'harbour'], [/\bhumor\b/i, 'humour'],
  [/\bcenter/i, 'centre'], [/\btheater/i, 'theatre'], [/\bmeters?\b/i, 'metre(s)'], [/\bkilometers?\b/i, 'kilometre(s)'],
  [/\btraveled|\btraveling|\btraveler/i, 'travelled/travelling/traveller'], [/\bgray\b/i, 'grey'],
  [/\brealiz/i, 'realis-'], [/\brecogniz/i, 'recognis-'], [/\bapologiz/i, 'apologis-'], [/\borganiz/i, 'organis-'],
  [/\bcriticiz/i, 'criticis-'], [/\bemphasiz/i, 'emphasis-'], [/\bdefense\b/i, 'defence'], [/\boffense\b/i, 'offence'],
  [/\bjewelry/i, 'jewellery'], [/\bcanceled|\bcanceling/i, 'cancelled/cancelling'], [/\bpajamas/i, 'pyjamas'],
  [/\bmom\b/i, 'mum'], [/\bfall\b(?= (?:of the year|season))/i, 'autumn']
];

export function usSpellings(en) {
  return US_SPELLINGS.map(([re, uk]) => [en.match(re)?.[0], uk]).filter(([found]) => found);
}
