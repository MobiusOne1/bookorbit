import type { StoryGuideTieType } from '@bookorbit/types';

import { FAMILY_AND_ROLE_WORDS, HONORIFICS, HONORIFIC_ONLY, NAME_PREFIX_WORDS, NUMBER_ONLY, TITLES, WORD_CHAR, WORD_EDGE } from './name-text';

/**
 * The words and patterns the story guide's code checks read, by the book's language. English is
 * what every check was tuned on and stays exactly as it was. Another language keeps the English
 * words, since translations keep "Mr. Holmes" and the like, adds its own, and swaps the patterns
 * that only fit English text.
 */
export interface StoryLexicon {
  language: string;
  /** The language's English name for a prompt ("Spanish"); null for English, whose prompts say nothing. */
  writeIn: string | null;
  titles: ReadonlySet<string>;
  namePrefixWords: ReadonlySet<string>;
  honorificOnly: ReadonlySet<string>;
  honorifics: ReadonlySet<string>;
  familyAndRoleWords: ReadonlySet<string>;
  /** A name made only of these is never a person ("Mom", "the Doctor"), unless it has another name. */
  roleOnly: ReadonlySet<string>;
  calendar: ReadonlySet<string>;
  /** A non-character entry named only by these is dropped ("The", "And"). */
  connectives: ReadonlySet<string>;
  numberOnly: RegExp;
  /** "House X": the words that make a group a house. */
  houseWords: readonly string[];
  /** The names checklist: capitalised runs, sentence starts, everyday words, and runs that are never names. */
  run: RegExp;
  /**
   * Articles and article contractions that mark the next capitalised word as a common noun, for a
   * language that capitalises every noun (German): a run after one, or opening with one, is left
   * off the checklist. Absent where capitals mean names.
   */
  determiners?: ReadonlySet<string>;
  /**
   * A possessive made with a bare "s" (German "Annas Zimmer"): on the checklist a run whose first
   * word is another run plus "s" counts as that run. Absent where the possessive has an apostrophe.
   */
  possessiveS?: boolean;
  /** Added to the names prompt for what a language does that the English prompt does not cover. */
  namesNote?: string;
  sentenceStart: RegExp;
  lowerWord: RegExp;
  pronounRuns: ReadonlySet<string>;
  /** First-person narration: dialogue to leave out, then first- and third-person pronouns. */
  dialogue: RegExp;
  firstPerson: RegExp;
  thirdPerson: RegExp;
  /** Lines, profiles and summaries. */
  narrator: RegExp;
  hedge: RegExp;
  placeholder: RegExp;
  /** Ties. */
  kinTitle: RegExp;
  familyWords: RegExp;
  possessiveKin: RegExp;
  elderTitle: Partial<Record<StoryGuideTieType, RegExp>>;
  tieStop: ReadonlySet<string>;
  firstPersonWords: readonly string[];
  nameToken: RegExp;
  quoteEdgeChars: string;
  /**
   * A name word as names are compared: Spanish spells one name with and without its accents ("Cárlos",
   * "Carlos"), German with and without its umlauts ("Müller", "Mueller").
   */
  nameFold: (word: string) => string;
}

function anyCase(word: string): string {
  return [...word].map((char) => `[${char}${char.toUpperCase()}]`).join('');
}

function words(list: string): string[] {
  return list.split(/\s+/u).filter(Boolean);
}

const EN_KIN_WORDS = words('aunt aunty auntie uncle cousin gran granny grandma grandpa nan nana');
const EN_FAMILY =
  `father|mother|fathers|mothers|parents?|son|sons|daughters?|child|children|kids?|brothers?|sisters?|siblings?|` +
  `twins?|aunt|aunts|aunty|auntie|uncles?|nieces?|nephews?|cousins?|wife|wives|husbands?|married|marry|marriage|wed|` +
  `wedded|wedding|widow|widower|betrothed|betrothal|engaged|engagement|fianc[eé]e?|bride|groom|promised|` +
  `grand${WORD_CHAR}*|great-${WORD_CHAR}+|step${WORD_CHAR}+|half-${WORD_CHAR}+|${WORD_CHAR}+-in-law|mum|mom|mommy|mummy|dad|daddy|da|ma|pa|papa|mama|family|` +
  `kin|kinsman|kinswoman|related|relatives?|relation|heir|firstborn|eldest|youngest`;
const EN_POSSESSIVE_KIN =
  `${WORD_EDGE}(?:his|her|my|your|their|our|${WORD_CHAR}+'s)\\s+(?:great[- ]|grand[- ]?)*(?:aunt|aunty|auntie|` +
  `uncle|cousin|gran|granny|grandma|grandpa|grandmother|grandfather|nan|nana)${WORD_EDGE}`;
const EN_AUNT_OR_UNCLE = '(?:great[- ])*(?:aunt|aunty|auntie|uncle)';
const EN_GRANDPARENT = '(?:great[- ])*(?:gran|granny|grandma|grandpa|grandmother|grandfather|nan|nana)';
const EN_FIRST_PERSON_WORDS = ['i', 'my', 'me', 'mine', 'myself', "i'm", "i've", "i'd", "i'll"];
const EN_HONORIFIC_PREFIX = 'Mr|Mrs|Ms|Dr|St';
// Dashes as escapes: the source holds no em dash characters.
const EN_QUOTE_EDGE_CHARS = '"\'.,;:!?…\u2014\u2013-()';

const EN_ROLE_ONLY = new Set([...FAMILY_AND_ROLE_WORDS, ...words('mommy daddy mummy granny gran nana grandmother grandfather auntie the my old')]);
const EN_CALENDAR = new Set(
  words(
    'monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december',
  ),
);

function capitalRun(prefixes: string, capital: string): RegExp {
  const prefix = `(?:(?:${prefixes})\\. )?`;
  const word = `${capital}[\\p{L}\\p{N}_’'-]*`;
  return new RegExp(`${prefix}${word}(?: ${prefix}${word})*`, 'gu');
}

export const ENGLISH_STORY_LEXICON: StoryLexicon = {
  language: 'en',
  writeIn: null,
  titles: TITLES,
  namePrefixWords: NAME_PREFIX_WORDS,
  honorificOnly: HONORIFIC_ONLY,
  honorifics: HONORIFICS,
  familyAndRoleWords: FAMILY_AND_ROLE_WORDS,
  roleOnly: EN_ROLE_ONLY,
  calendar: EN_CALENDAR,
  connectives: new Set(['the', 'and']),
  numberOnly: NUMBER_ONLY,
  houseWords: ['house'],
  run: capitalRun(EN_HONORIFIC_PREFIX, '[A-Z]'),
  sentenceStart: /(?:^|[.!?…]["”’]?\s+|["“]\s*)\n?$/u,
  lowerWord: new RegExp(`(?<!${WORD_CHAR})[a-z][\\p{L}\\p{N}_’'-]*`, 'gu'),
  pronounRuns: new Set(['I', 'I’m', 'I’ve', 'I’ll', 'I’d', 'Mr', 'Mrs']),
  dialogue: /“[^”]*”|"[^"\n]*"/gu,
  firstPerson: new RegExp(
    `${WORD_EDGE}I${WORD_EDGE}|${WORD_EDGE}I[’'](?:m|d|ll|ve)${WORD_EDGE}|${WORD_EDGE}(?:[Mm]e|[Mm]y|[Mm]ine|[Mm]yself)${WORD_EDGE}`,
    'gu',
  ),
  thirdPerson: new RegExp(`${WORD_EDGE}(?:he|she|him|her|his|hers|himself|herself)${WORD_EDGE}`, 'giu'),
  narrator: new RegExp(`${WORD_EDGE}the narrator${WORD_EDGE}`, 'iu'),
  hedge: new RegExp(`${WORD_EDGE}or${WORD_EDGE}`, 'iu'),
  placeholder: /^(?:none|unknown|n\/?a|no (?:identity )?line|not (?:stated|known))$/iu,
  kinTitle: new RegExp(`${WORD_EDGE}(?:${EN_KIN_WORDS.map(anyCase).join('|')})\\s+[A-Z]`, 'u'),
  familyWords: new RegExp(`${WORD_EDGE}(?:${EN_FAMILY})${WORD_EDGE}`, 'iu'),
  possessiveKin: new RegExp(EN_POSSESSIVE_KIN, 'iu'),
  elderTitle: {
    aunt_or_uncle_of: new RegExp(`^${EN_AUNT_OR_UNCLE}${WORD_EDGE}`, 'iu'),
    grandparent_of: new RegExp(`^${EN_GRANDPARENT}${WORD_EDGE}`, 'iu'),
  },
  tieStop: new Set([...HONORIFICS, ...FAMILY_AND_ROLE_WORDS, 'the', 'of', 'and', 'mr', 'mrs', 'ms', 'miss']),
  firstPersonWords: EN_FIRST_PERSON_WORDS,
  nameToken: /[A-Za-z][\p{L}\p{N}_']*/gu,
  quoteEdgeChars: EN_QUOTE_EDGE_CHARS,
  nameFold: (word) => word,
};

// Spanish. Words are given with and without accents, since older texts and OCR drop them.
const ES_TITLES = words(
  'señor señora señorita senor senora senorita sr sra srta don doña dona dña dª d fray sor san santo santa rey reina ' +
    'príncipe principe princesa infante infanta duque duquesa marqués marques marquesa conde condesa barón baron baronesa ' +
    'vizconde vizcondesa capitán capitan coronel general comandante teniente padre madre hermano hermana tío tio tía tia ' +
    'primo prima abuelo abuela maestro maestra amo ama doctor doctora dr dra casa el la los las de del y joven viejo vieja gran',
);
const ES_NAME_PREFIX_WORDS = words(
  'detective inspector inspectora comisario comisaria agente oficial sargento cabo juez jueza alcalde alcaldesa presidente ' +
    'presidenta senador senadora ministro ministra profesor profesora doctor doctora enfermero enfermera reverendo cura ' +
    'párroco parroco obispo arzobispo cardenal emperador emperatriz jefe jefa licenciado abogado notario médico medico ' +
    'nuestro nuestra mi pequeño pequeña pequeno pequena',
);
const ES_HONORIFIC_ONLY = words(
  'majestad alteza excelencia señoría señoria usía usia vuecencia merced vuesa vuestra vuestro su sus usted ustedes ' +
    'ilustrísima ilustrisima eminencia santidad reverencia guardia guardias',
);
const ES_HONORIFICS = words(
  'señor señora señorita senor senora senorita sr sra srta don doña dona dña d dr dra doctor doctora profesor profesora tío tía tio tia',
);
const ES_FAMILY_AND_ROLE_WORDS = words(
  'padre madre papá mamá papaíto mamaíta abuelo abuela abuelito abuelita tío tía tio tia hijo hija hermano hermana ' +
    'señor señora señorita senor senora rey reina príncipe principe princesa general coronel doctor doctora capitán capitan ' +
    'maestro maestra amo ama profesor profesora',
);
const ES_ROLE_ONLY = words('mami papi nana yaya yayo el la mi viejo vieja');
const ES_CALENDAR = words(
  'lunes martes miércoles miercoles jueves viernes sábado sabado domingo enero febrero marzo abril mayo junio julio ' +
    'agosto septiembre setiembre octubre noviembre diciembre',
);
const ES_NUMBER_WORDS =
  'cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciséis|dieciseis|' +
  'diecisiete|dieciocho|diecinueve|veinte|veintiuno|veintidós|veintidos|veintitrés|veintitres|treinta|cuarenta|cincuenta|' +
  'sesenta|setenta|ochenta|noventa|cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|mil';
const ES_KIN_WORDS = words('tío tía tio tia primo prima abuelo abuela abuelito abuelita yayo yaya');
const ES_FAMILY =
  `padres?|madres?|hij[oa]s?|herman[oa]s?|hermanastr[oa]s?|t[ií][oa]s?|sobrin[oa]s?|prim[oa]s?|espos[oa]s?|maridos?|mujer|` +
  `casad[oa]s?|casar${WORD_CHAR}*|cas[oó]|bodas?|matrimonios?|viud[oa]s?|prometid[oa]s?|novi[oa]s?|compromiso|` +
  `abuel${WORD_CHAR}*|bisabuel${WORD_CHAR}*|niet[oa]s?|biznie${WORD_CHAR}*|suegr[oa]s?|cuñad[oa]s?|cunad[oa]s?|yernos?|nueras?|` +
  `padrastros?|madrastras?|hijastr[oa]s?|pap[aá]|mam[aá]|familias?|familiar(?:es)?|parientes?|parentesco|emparentad[oa]s?|` +
  `herederos?|herederas?|primog[eé]nit[oa]s?|mayor|menor|gemel[oa]s?|melliz[oa]s?|hu[eé]rfan[oa]s?|linaje|sangre`;
const ES_KIN = '(?:t[ií][oa]s?|prim[oa]s?|abuel[oa]s?|abuelit[oa]s?|yay[oa]s?)';
const ES_POSSESSIVE_KIN = `${WORD_EDGE}(?:su|sus|mi|mis|tu|tus|nuestr[oa]s?|vuestr[oa]s?)\\s+${ES_KIN}${WORD_EDGE}|${WORD_EDGE}${ES_KIN}\\s+del?${WORD_EDGE}`;
const ES_FIRST_PERSON_WORDS = ['yo', 'me', 'mi', 'mí', 'mis', 'conmigo', 'mío', 'mía', 'míos', 'mías'];

function union(english: ReadonlySet<string>, more: readonly string[]): ReadonlySet<string> {
  return new Set([...english, ...more]);
}

const ES_TITLE_SET = union(TITLES, ES_TITLES);
const ES_HONORIFIC_SET = union(HONORIFICS, ES_HONORIFICS);
const ES_FAMILY_SET = union(FAMILY_AND_ROLE_WORDS, ES_FAMILY_AND_ROLE_WORDS);

export const SPANISH_STORY_LEXICON: StoryLexicon = {
  language: 'es',
  writeIn: 'Spanish',
  titles: ES_TITLE_SET,
  namePrefixWords: union(NAME_PREFIX_WORDS, ES_NAME_PREFIX_WORDS),
  honorificOnly: union(HONORIFIC_ONLY, ES_HONORIFIC_ONLY),
  honorifics: ES_HONORIFIC_SET,
  familyAndRoleWords: ES_FAMILY_SET,
  roleOnly: union(EN_ROLE_ONLY, [...ES_FAMILY_AND_ROLE_WORDS, ...ES_ROLE_ONLY]),
  calendar: union(EN_CALENDAR, ES_CALENDAR),
  connectives: new Set(['the', 'and', 'el', 'la', 'los', 'las', 'y', 'e']),
  numberOnly: new RegExp(`^(?:\\d+|(?:${ES_NUMBER_WORDS})(?:(?:[- ]| y )(?:${ES_NUMBER_WORDS}))*)$`, 'iu'),
  houseWords: ['house', 'casa'],
  run: capitalRun(`${EN_HONORIFIC_PREFIX}|Sr|Sra|Srta|Dra|Dña|D|Sto|Sta`, '\\p{Lu}'),
  // Spanish opens questions and exclamations with ¿ and ¡, and dialogue with a dash.
  sentenceStart: /(?:^|[.!?…]["”’»]?\s+|["“«\u2014\u2013\u2015]\s*)[¿¡]?\n?$/u,
  lowerWord: new RegExp(`(?<!${WORD_CHAR})\\p{Ll}[\\p{L}\\p{N}_’'-]*`, 'gu'),
  // "Ud." and "Sr." are capitalised mid-sentence without naming anyone.
  pronounRuns: new Set(['Ud', 'Uds', 'Vd', 'Vds', 'Usted', 'Ustedes', 'Sr', 'Sra', 'Srta', 'Dr', 'Dra', 'D', 'Dña']),
  // A line that opens with a dash is dialogue, the speaker's tag included.
  dialogue: /“[^”]*”|"[^"\n]*"|«[^»]*»|^[ \t]*[\u2014\u2013\u2015].*$/gmu,
  firstPerson: new RegExp(`${WORD_EDGE}(?:yo|me|mi|mí|mis|conmigo|mío|mía|míos|mías)${WORD_EDGE}`, 'giu'),
  thirdPerson: new RegExp(`${WORD_EDGE}(?:él|ella|su|sus|suyo|suya|suyos|suyas|consigo|le|les)${WORD_EDGE}`, 'giu'),
  narrator: new RegExp(`${WORD_EDGE}(?:the narrator|el narrador|la narradora)${WORD_EDGE}`, 'iu'),
  hedge: new RegExp(`${WORD_EDGE}(?:or|o|u)${WORD_EDGE}`, 'iu'),
  placeholder:
    /^(?:none|unknown|n\/?a|no (?:identity )?line|not (?:stated|known)|ningun[oa]?|ningún|desconocid[oa]|sin (?:datos|l[ií]nea)|no (?:consta|se sabe))$/iu,
  kinTitle: new RegExp(`${WORD_EDGE}(?:${[...EN_KIN_WORDS, ...ES_KIN_WORDS].map(anyCase).join('|')})\\s+\\p{Lu}`, 'u'),
  familyWords: new RegExp(`${WORD_EDGE}(?:${EN_FAMILY}|${ES_FAMILY})${WORD_EDGE}`, 'iu'),
  possessiveKin: new RegExp(`${EN_POSSESSIVE_KIN}|${ES_POSSESSIVE_KIN}`, 'iu'),
  elderTitle: {
    aunt_or_uncle_of: new RegExp(`^(?:${EN_AUNT_OR_UNCLE}|t[ií][oa])${WORD_EDGE}`, 'iu'),
    grandparent_of: new RegExp(`^(?:${EN_GRANDPARENT}|abuel[oa]|abuelit[oa]|yay[oa])${WORD_EDGE}`, 'iu'),
  },
  tieStop: new Set([
    ...ES_HONORIFIC_SET,
    ...ES_FAMILY_SET,
    'the',
    'of',
    'and',
    'mr',
    'mrs',
    'ms',
    'miss',
    'el',
    'la',
    'los',
    'las',
    'de',
    'del',
    'y',
  ]),
  firstPersonWords: ES_FIRST_PERSON_WORDS,
  nameToken: /\p{L}[\p{L}\p{N}_']*/gu,
  quoteEdgeChars: `${EN_QUOTE_EDGE_CHARS}¿¡«»`,
  // Grave, acute, circumflex and diaeresis go; the tilde stays, since "ñ" is its own letter.
  nameFold: (word) =>
    word
      .normalize('NFD')
      .replace(/[\u0300-\u0302\u0308]/gu, '')
      .normalize('NFC'),
};

// German. Every noun is capitalised, so the checklist leaves out runs after an article, and names
// compare with umlauts and ß spelled out ("Müller", "Mueller"), as older texts and OCR write them.
const DE_TITLES = words(
  'herr herrn frau fräulein frl hr fr prof professor professorin doktor graf gräfin fürst fürstin herzog herzogin ' +
    'könig königin prinz prinzessin kaiser kaiserin baron baronin freiherr freifrau ritter sankt heilige heiliger ' +
    'onkel tante vetter cousine base oma opa großmutter großvater mutter vater bruder schwester meister meisterin ' +
    'hauptmann oberst major leutnant kapitän der die das den dem des von vom zu zur und alte alter junge junger haus',
);
const DE_NAME_PREFIX_WORDS = words(
  'kommissar kommissarin inspektor inspektorin detektiv detektivin wachtmeister polizist polizistin pfarrer pastor pater ' +
    'bischof erzbischof kardinal richter richterin bürgermeister bürgermeisterin präsident präsidentin senator senatorin ' +
    'minister ministerin kanzler kanzlerin direktor direktorin lehrer lehrerin arzt ärztin notar anwalt anwältin ' +
    'kaplan abt äbtissin mein meine unser unsere kleine kleiner',
);
const DE_HONORIFIC_ONLY = words(
  'majestät hoheit exzellenz durchlaucht eminenz heiligkeit gnaden euer eure ihre seine hochwürden wache wachen',
);
const DE_HONORIFICS = words('herr herrn frau fräulein frl hr fr dr doktor prof professor professorin onkel tante');
const DE_FAMILY_AND_ROLE_WORDS = words(
  'vater mutter papa mama vati mutti oma opa omi opi großmutter großvater onkel tante sohn tochter bruder schwester ' +
    'herr frau fräulein könig königin prinz prinzessin general oberst doktor kapitän hauptmann meister meisterin ' +
    'lehrer lehrerin professor professorin',
);
const DE_ROLE_ONLY = words('mami papi der die das mein meine alte alter');
const DE_CALENDAR = words(
  'montag dienstag mittwoch donnerstag freitag samstag sonnabend sonntag januar jänner februar feber märz april mai juni ' +
    'juli august september oktober november dezember',
);
const DE_NUMBER_WORDS =
  'null|ein|eins|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|dreizehn|vierzehn|fünfzehn|sechzehn|' +
  'siebzehn|achtzehn|neunzehn|zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend';
const DE_KIN_WORDS = words('onkel tante oma opa omi opi großmutter großvater großtante großonkel vetter cousin cousine base muhme');
const DE_FAMILY =
  `v[aä]ter|m[uü]tter|eltern|elternteil|s[oö]hne?|t[oö]chter|kind(?:er)?|br[uü]der|schwestern?|geschwister|zwillinge?|` +
  `onkel|tanten?|neffen?|nichten?|vettern?|cousinen?|ehefrau|ehemann|gatte|gattin|gemahl|gemahlin|verheiratet|heirat${WORD_CHAR}*|` +
  `hochzeit|eheleute|ehepaar|witwer?|verlobt${WORD_CHAR}*|verlobung|braut|bräutigam|enkel${WORD_CHAR}*|` +
  `(?:ur)?gro(?:ß|ss)(?:eltern|v[aä]ter|m[uü]tter|onkel|tanten?|neffen?|nichten?|kind(?:er)?|s[oö]hne?|t[oö]chter|mama|papa)|` +
  `schwieger${WORD_CHAR}*|stief${WORD_CHAR}+|halbbr[uü]der|halbschwestern?|schwager|schwägerin|papa|mama|vati|mutti|` +
  `familien?|verwandt${WORD_CHAR}*|erbe|erbin|erben|erstgeboren${WORD_CHAR}*|[aä]ltest${WORD_CHAR}*|j[uü]ngst${WORD_CHAR}*|blut`;
const DE_KIN = '(?:gro(?:ß|ss))?(?:onkel|tante|vetter|cousin|cousine|oma|opa|omi|opi|mutter|vater)';
const DE_POSSESSIVE_KIN =
  `${WORD_EDGE}(?:(?:sein|ihr|mein|dein|unser|euer|eur)(?:e|em|en|er|es)?|${WORD_CHAR}+s)\\s+${DE_KIN}${WORD_EDGE}|` +
  `${WORD_EDGE}${DE_KIN}\\s+(?:von|des|der)${WORD_EDGE}`;
const DE_FIRST_PERSON_WORDS = ['ich', 'mich', 'mir', 'mein', 'meine', 'meinen', 'meinem', 'meiner', 'meines'];
const DE_DETERMINERS = words(
  'der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines ' +
    'dieser diese dieses diesen diesem jener jene jenes jenen jenem jeder jede jedes jeden jedem ' +
    'im am zum zur vom beim ins ans aufs durchs fürs ums',
);

const DE_TITLE_SET = union(TITLES, DE_TITLES);
const DE_HONORIFIC_SET = union(HONORIFICS, DE_HONORIFICS);
const DE_FAMILY_SET = union(FAMILY_AND_ROLE_WORDS, DE_FAMILY_AND_ROLE_WORDS);

export const GERMAN_STORY_LEXICON: StoryLexicon = {
  language: 'de',
  writeIn: 'German',
  titles: DE_TITLE_SET,
  namePrefixWords: union(NAME_PREFIX_WORDS, DE_NAME_PREFIX_WORDS),
  honorificOnly: union(HONORIFIC_ONLY, DE_HONORIFIC_ONLY),
  honorifics: DE_HONORIFIC_SET,
  familyAndRoleWords: DE_FAMILY_SET,
  roleOnly: union(EN_ROLE_ONLY, [...DE_FAMILY_AND_ROLE_WORDS, ...DE_ROLE_ONLY]),
  calendar: union(EN_CALENDAR, DE_CALENDAR),
  connectives: new Set(['the', 'and', 'der', 'die', 'das', 'den', 'dem', 'des', 'und']),
  numberOnly: new RegExp(`^(?:\\d+|(?:${DE_NUMBER_WORDS})(?:(?:[- ]|und)?(?:${DE_NUMBER_WORDS}))*)$`, 'iu'),
  houseWords: ['house', 'haus'],
  run: capitalRun(`${EN_HONORIFIC_PREFIX}|Hr|Fr|Frl|Prof`, '\\p{Lu}'),
  determiners: new Set(DE_DETERMINERS),
  possessiveS: true,
  namesNote:
    'The chapter is in German. German marks a possessive with a bare "s": in "Annas Zimmer" or "Pauls Vater" the name is Anna or ' +
    'Paul, so write down Anna or Paul, never "Annas", "Pauls" or the whole phrase, and never as an alias; the same goes for a full ' +
    'name ("Anna Webers Haus" names Anna Weber). German capitalises every ' +
    'noun, so a capitalised word such as "Zimmer", "Augen", "Vater" or "Wohnung" is not a name, and neither is a phrase that joins ' +
    'a name to one ("Pauls Wohnung"). Treat a word as a name only when English would capitalise it too: a sport, school subject, ' +
    'meal, career or contract ("Eishockey", "Kunstgeschichte", "Blumenkohl", "NHL-Karriere", "All-Star-Spiel", "Harvard-Abschluss") ' +
    'is not one. A preposition before a name ("In Berlin") is not part of it.',
  // German dialogue opens with „ or », and closes with “ or «.
  sentenceStart: /(?:^|[.!?…]["”“’«»‹›]?\s+|["„“»«‹›]\s*)\n?$/u,
  lowerWord: new RegExp(`(?<!${WORD_CHAR})\\p{Ll}[\\p{L}\\p{N}_’'-]*`, 'gu'),
  // The polite "Sie" and its forms, and the "Du" of letters, are capitalised without naming anyone.
  pronounRuns: new Set([
    'Sie',
    'Ihnen',
    'Ihr',
    'Ihre',
    'Ihrem',
    'Ihren',
    'Ihrer',
    'Ihres',
    'Du',
    'Dich',
    'Dir',
    'Dein',
    'Deine',
    'Deinem',
    'Deinen',
    'Deiner',
    'Deines',
    'Euch',
    'Euer',
    'Eure',
    'Hr',
    'Fr',
    'Frl',
    'Dr',
    'Prof',
  ]),
  dialogue: /„[^“”]*[“”]|“[^”]*”|"[^"\n]*"|»[^«]*«|«[^»]*»/gu,
  firstPerson: new RegExp(`${WORD_EDGE}(?:ich|mich|mir|mein|meine|meinen|meinem|meiner|meines)${WORD_EDGE}`, 'giu'),
  thirdPerson: new RegExp(
    `${WORD_EDGE}(?:er|sie|ihn|ihm|sein|seine|seinen|seinem|seiner|seines|ihr|ihre|ihren|ihrem|ihrer|ihres|sich)${WORD_EDGE}`,
    'giu',
  ),
  narrator: new RegExp(`${WORD_EDGE}(?:the narrator|(?:der|die|des|dem|den) erzähler(?:in|s)?)${WORD_EDGE}`, 'iu'),
  hedge: new RegExp(`${WORD_EDGE}(?:or|oder)${WORD_EDGE}`, 'iu'),
  placeholder: new RegExp(
    '^(?:none|unknown|n/?a|no (?:identity )?line|not (?:stated|known)|' +
      'kein(?:e|er|es)?|nichts|unbekannt|nicht (?:bekannt|angegeben)|keine angabe|ohne angabe|k\\. ?a\\.?)$',
    'iu',
  ),
  kinTitle: new RegExp(`${WORD_EDGE}(?:${[...EN_KIN_WORDS, ...DE_KIN_WORDS].map(anyCase).join('|')})\\s+\\p{Lu}`, 'u'),
  familyWords: new RegExp(`${WORD_EDGE}(?:${EN_FAMILY}|${DE_FAMILY})${WORD_EDGE}`, 'iu'),
  possessiveKin: new RegExp(`${EN_POSSESSIVE_KIN}|${DE_POSSESSIVE_KIN}`, 'iu'),
  elderTitle: {
    aunt_or_uncle_of: new RegExp(`^(?:${EN_AUNT_OR_UNCLE}|(?:gro(?:ß|ss))?(?:onkel|tante)|ohm|muhme)${WORD_EDGE}`, 'iu'),
    grandparent_of: new RegExp(`^(?:${EN_GRANDPARENT}|oma|opa|omi|opi|gro(?:ß|ss)(?:mutter|vater|mama|papa))${WORD_EDGE}`, 'iu'),
  },
  tieStop: new Set([
    ...DE_HONORIFIC_SET,
    ...DE_FAMILY_SET,
    'the',
    'of',
    'and',
    'mr',
    'mrs',
    'ms',
    'miss',
    'der',
    'die',
    'das',
    'den',
    'dem',
    'des',
    'von',
    'vom',
    'zu',
    'und',
  ]),
  firstPersonWords: DE_FIRST_PERSON_WORDS,
  nameToken: /\p{L}[\p{L}\p{N}_']*/gu,
  quoteEdgeChars: `${EN_QUOTE_EDGE_CHARS}„“”‚‘»«›‹`,
  // Umlauts and ß spelled out, so "Müller" and "Mueller", "Strauß" and "Strauss" are one name.
  nameFold: (word) =>
    word
      .normalize('NFC')
      .replace(/ä/gu, 'ae')
      .replace(/ö/gu, 'oe')
      .replace(/ü/gu, 'ue')
      .replace(/Ä/gu, 'Ae')
      .replace(/Ö/gu, 'Oe')
      .replace(/Ü/gu, 'Ue')
      .replace(/ß/gu, 'ss'),
};

const LEXICONS: Readonly<Record<string, StoryLexicon>> = {
  en: ENGLISH_STORY_LEXICON,
  es: SPANISH_STORY_LEXICON,
  de: GERMAN_STORY_LEXICON,
};

/** The lexicon for a book's language; English for one without its own. */
export function storyLexicon(language: string | null | undefined): StoryLexicon {
  return (language && LEXICONS[language]) || ENGLISH_STORY_LEXICON;
}

/** A system prompt with the language to write in, before its answer shape; unchanged for English. */
export function writingIn(system: string, lexicon: StoryLexicon, what: string): string {
  if (!lexicon.writeIn) return system;
  const at = system.lastIndexOf('Answer with JSON only');
  const rule = `Write ${what} in ${lexicon.writeIn}.\n`;
  return at < 0 ? `${system}\n${rule}` : system.slice(0, at) + rule + system.slice(at);
}
