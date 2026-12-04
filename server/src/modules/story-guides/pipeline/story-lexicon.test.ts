import { LINES_SYSTEM, isPlaceholder, lineProblem, linesRequest, type LineNames } from './lines-step';
import { mergeNames } from './merge-step';
import { isNumberOnly, ownWords } from './name-text';
import {
  NAMES_SYSTEM,
  bookFilter,
  dropRoleNames,
  nameCandidates,
  namesRequest,
  toldInFirstPerson,
  validateEntries,
  type RawNameEntry,
} from './names-step';
import { profileProblem, profilesRequest, profilesRewriteRequest } from './profiles-step';
import { applyReview, reviewGroups } from './review-step';
import { syntheticNames, syntheticText } from './step-context.testing';
import { summariesRequest, summariesRewriteRequest, summaryProblem } from './summaries-step';
import { ENGLISH_STORY_LEXICON, GERMAN_STORY_LEXICON, SPANISH_STORY_LEXICON, storyLexicon, writingIn } from './story-lexicon';
import { findQuote, nameTokens } from './ties-step';

const es = SPANISH_STORY_LEXICON;
const de = GERMAN_STORY_LEXICON;

function entry(name: string, aliases: string[] = [], kind = 'character'): RawNameEntry {
  return { name, aliases, kind, what: '' };
}

describe('story lexicon', () => {
  it('picks the lexicon by language, English for any other', () => {
    expect(storyLexicon('es')).toBe(SPANISH_STORY_LEXICON);
    expect(storyLexicon('de')).toBe(GERMAN_STORY_LEXICON);
    expect(storyLexicon('en')).toBe(ENGLISH_STORY_LEXICON);
    expect(storyLexicon('pt')).toBe(ENGLISH_STORY_LEXICON);
    expect(storyLexicon(null)).toBe(ENGLISH_STORY_LEXICON);
  });

  it('asks for Spanish before the answer shape and leaves English prompts alone', () => {
    expect(writingIn(LINES_SYSTEM, ENGLISH_STORY_LEXICON, 'every identity line')).toBe(LINES_SYSTEM);
    expect(linesRequest([]).system).toBe(LINES_SYSTEM);
    const spanish = linesRequest([], es).system;
    expect(spanish).toContain('Use the names exactly as given.\nWrite every identity line in Spanish.\nAnswer with JSON only');
  });

  describe('Spanish names checklist', () => {
    it('lists accented names, names after a title, and nothing a question or dialogue opens', () => {
      const text =
        '\u2014¿Dónde está Óscar? \u2014preguntó el Sr. Golfín.\n\n' +
        'Ángela miró a Óscar y a Teodoro Golfín. ¡Vamos! dijo ella.\n\n' +
        'Ud. no conoce a Nela, contestó Ángela.';
      const listed = nameCandidates(text, es);
      expect(listed).toEqual(expect.arrayContaining(['Óscar', 'Sr. Golfín', 'Teodoro Golfín', 'Nela', 'Ángela']));
      expect(listed).not.toContain('Dónde');
      expect(listed).not.toContain('Vamos');
      expect(listed).not.toContain('Ud');
    });

    it('reads English accents out of the checklist as before', () => {
      expect(nameCandidates('They met Óscar in town. Óscar smiled.')).not.toContain('Óscar');
    });
  });

  describe('Spanish narration', () => {
    const firstPerson =
      'Yo no sabía qué hacer. Mi padre me miró desde la puerta y yo bajé los ojos.\n' +
      '\u2014No te vayas \u2014me dijo él\u2014. Mañana será otro día.\n' +
      'Aquella noche no dormí. Pensé en mi madre y en mis hermanos, que me esperaban lejos.';
    const thirdPerson =
      'Ella no sabía qué hacer. Su padre la miró desde la puerta y ella bajó los ojos.\n' +
      '\u2014Yo no me voy, mi padre \u2014le dijo ella\u2014. Mañana será otro día, y mi vida es mía.\n' +
      'Aquella noche no durmió. Pensó en su madre y en sus hermanos, que le esperaban lejos.';

    it('tells first-person narration from dialogue in the first person', () => {
      expect(toldInFirstPerson(firstPerson, es)).toBe(true);
      expect(toldInFirstPerson(thirdPerson, es)).toBe(false);
    });
  });

  describe('Spanish names', () => {
    it('drops titles, articles and particles from a name own words', () => {
      expect(ownWords('Doña Perfecta', es)).toEqual(['perfecta']);
      expect(ownWords('Pablo de Penáguilas', es)).toEqual(['pablo', 'penaguilas']);
      expect(ownWords('el señor Golfín', es)).toEqual(['golfin']);
      expect(ownWords('Doña Perfecta')).toEqual(['doña', 'perfecta']);
    });

    it('drops role words, days and articles as entries', () => {
      const book = { title: 'Marianela', authors: ['Benito Pérez Galdós'] };
      expect(dropRoleNames([entry('Mamá'), entry('Abuela', ['Doña Ana'])], es).map((item) => item.name)).toEqual(['Doña Ana']);
      expect(
        bookFilter([entry('Lunes', [], 'event'), entry('La', [], 'place'), entry('Socartes', [], 'place')], book, es).map((item) => item.name),
      ).toEqual(['Socartes']);
      expect(isNumberOnly('Veintidós', es.numberOnly)).toBe(true);
      expect(isNumberOnly('Teodoro', es.numberOnly)).toBe(false);
    });

    it('compares names without their accents, keeping the ñ', () => {
      expect(ownWords('D. Cárlos Golfin', es)).toEqual(['carlos', 'golfin']);
      expect(ownWords('Lúcas', es)).toEqual(ownWords('Lucas', es));
      expect(ownWords('Peña', es)).toEqual(['peña']);
      expect(ownWords('Zoë Hart')).toEqual(['zoë', 'hart']);
    });

    it('lets the review join one person spelled with and without accents', () => {
      const text = syntheticText([['Cárlos Golfin dirigía las minas.'], ['Carlos Golfín volvió a casa.']]);
      const names = syntheticNames(text, { c1p1: [['Cárlos Golfin']], c2p1: [['Carlos Golfín']] });
      const merge = mergeNames(text.passages, names, es);
      const groups = reviewGroups([{ ids: merge.entities.map((entity) => entity.id) }], merge, text);
      const spanish = applyReview(groups, merge, text, es);
      expect(spanish.blocked).toEqual([]);
      expect(spanish.cast).toHaveLength(1);
      expect(applyReview(groups, merge, text).blocked.map((item) => item.reason)).toEqual(['another-person']);
    });

    it('keeps a title and surname alias only for the person with that surname', () => {
      const text = 'Teodoro Golfín llegó. El Sr. Golfín y el Sr. Centeno hablaron.';
      const [kept] = validateEntries([entry('Teodoro Golfín', ['Sr. Golfín', 'Sr. Centeno'])], text, es);
      expect(kept.aliases).toEqual(['Sr. Golfín']);
    });
  });

  describe('Spanish lines', () => {
    const names: LineNames = { later: [], visible: [], lexicon: es };

    it('refuses a hedge and "the narrator" in Spanish', () => {
      expect(lineProblem('Hermana o prima de Pablo', names)?.reason).toBe('hedged');
      expect(lineProblem('Amiga de la narradora', names)?.reason).toBe('narrator');
      expect(lineProblem('Hermana de Pablo, vive en Socartes', names)).toBeNull();
    });

    it('treats Spanish placeholders as no line', () => {
      expect(isPlaceholder('Ninguna', es)).toBe(true);
      expect(isPlaceholder('Desconocido.', es)).toBe(true);
      expect(isPlaceholder('Ninguna')).toBe(false);
    });
  });

  describe('Spanish ties', () => {
    it('reads accented names and leaves out titles and family words', () => {
      expect([...nameTokens(['Ángela', 'Doña Perfecta', 'tía Remedios'], es)]).toEqual(['ángela', 'perfecta', 'remedios']);
      expect([...nameTokens(['Ángela'])]).toEqual(['ngela']);
    });

    it('finds a quote whatever Spanish punctuation edges it', () => {
      const text = '\u2014¿Dónde está mi hermana? \u2014preguntó Pablo.';
      expect(findQuote('¿Dónde está mi hermana?', text, es)).not.toBeNull();
      expect(findQuote('«Dónde está mi hermana»', text, es)).not.toBeNull();
    });

    it('treats a possessive before a Spanish kin word as kinship', () => {
      expect(es.kinTitle.test('la tía Remedios llegó')).toBe(true);
      expect(es.possessiveKin.test('su tía Remedios')).toBe(true);
      expect(es.possessiveKin.test('la tía de Pablo')).toBe(true);
      expect(es.familyWords.test('es hermana de Pablo')).toBe(true);
      expect(es.elderTitle.aunt_or_uncle_of!.test('Tía Remedios')).toBe(true);
      expect(es.elderTitle.grandparent_of!.test('Abuela Ana')).toBe(true);
    });
  });

  it('asks for German before the answer shape', () => {
    const german = linesRequest([], de).system;
    expect(german).toContain('Use the names exactly as given.\nWrite every identity line in German.\nAnswer with JSON only');
  });

  describe('German names checklist', () => {
    it('lists names, and leaves out nouns after an article, the polite Sie and sentence openers', () => {
      const text =
        '„Wo ist Effi?“, fragte Frau von Briest. Die Tür stand offen, und im Garten lag der Ball.\n\n' +
        'Effi sah Innstetten und Dr. Rummschüttel an. Sie lachte. Am Abend kam Crampas.\n\n' +
        '„Kennen Sie Crampas?“, fragte Innstetten. Der Hund lief zu Rollo und Effi.';
      const listed = nameCandidates(text, de);
      expect(listed).toEqual(expect.arrayContaining(['Effi', 'Innstetten', 'Dr. Rummschüttel', 'Crampas', 'Rollo']));
      expect(listed).not.toContain('Tür');
      expect(listed).not.toContain('Garten');
      expect(listed).not.toContain('Ball');
      expect(listed).not.toContain('Hund');
      expect(listed).not.toContain('Die Tür');
      expect(listed).not.toContain('Sie');
      expect(listed).not.toContain('Abend');
    });

    it('keeps the English checklist free of the German article rule', () => {
      expect(nameCandidates('They met in the Garden. Later the Garden was quiet.')).toContain('Garden');
    });
  });

  describe('German narration', () => {
    const firstPerson =
      'Ich wusste nicht, was ich tun sollte. Mein Vater sah mich von der Tür aus an, und ich senkte den Blick.\n' +
      '„Geh nicht“, sagte er zu mir. „Morgen ist ein neuer Tag.“\n' +
      'In jener Nacht schlief ich nicht. Ich dachte an meine Mutter und an meine Brüder, die weit weg auf mich warteten.';
    const thirdPerson =
      'Sie wusste nicht, was sie tun sollte. Ihr Vater sah sie von der Tür aus an, und sie senkte den Blick.\n' +
      '„Ich gehe nicht, mein Vater“, sagte sie. „Morgen ist ein neuer Tag, und mein Leben gehört mir.“\n' +
      'In jener Nacht schlief sie nicht. Sie dachte an ihre Mutter und an ihre Brüder, die weit weg auf sie warteten.';

    it('tells first-person narration from dialogue in the first person', () => {
      expect(toldInFirstPerson(firstPerson, de)).toBe(true);
      expect(toldInFirstPerson(thirdPerson, de)).toBe(false);
    });
  });

  describe('German names', () => {
    it('drops titles, articles and particles from a name own words', () => {
      expect(ownWords('Frau von Briest', de)).toEqual(['briest']);
      expect(ownWords('Herr Pastor Niemeyer', de)).toEqual(['niemeyer']);
      expect(ownWords('der alte Briest', de)).toEqual(['briest']);
      expect(ownWords('Frau von Briest')).toEqual(['frau', 'von', 'briest']);
    });

    it('drops role words, days and articles as entries', () => {
      const book = { title: 'Effi Briest', authors: ['Theodor Fontane'] };
      const kept = dropRoleNames([entry('Mama'), entry('Großmutter', ['Frau von Briest'])], de);
      expect(kept.map((item) => item.name)).toEqual(['Frau von Briest']);
      const entries = [entry('Montag', [], 'event'), entry('Die', [], 'place'), entry('Kessin', [], 'place')];
      expect(bookFilter(entries, book, de).map((item) => item.name)).toEqual(['Kessin']);
      expect(isNumberOnly('Dreiundzwanzig', de.numberOnly)).toBe(true);
      expect(isNumberOnly('Zweihundert', de.numberOnly)).toBe(true);
      expect(isNumberOnly('Innstetten', de.numberOnly)).toBe(false);
    });

    it('compares names with umlauts and ß spelled out', () => {
      expect(ownWords('Müller', de)).toEqual(ownWords('Mueller', de));
      expect(ownWords('Strauß', de)).toEqual(['strauss']);
      expect(ownWords('Müller')).toEqual(['müller']);
    });

    it('lets the review join one person spelled with and without umlauts', () => {
      const text = syntheticText([['Jörg Müller leitete die Mühle.'], ['Joerg Mueller kam nach Hause.']]);
      const names = syntheticNames(text, { c1p1: [['Jörg Müller']], c2p1: [['Joerg Mueller']] });
      const merge = mergeNames(text.passages, names, de);
      const groups = reviewGroups([{ ids: merge.entities.map((entity) => entity.id) }], merge, text);
      const german = applyReview(groups, merge, text, de);
      expect(german.blocked).toEqual([]);
      expect(german.cast).toHaveLength(1);
    });

    it('keeps a title and surname alias only for the person with that surname', () => {
      const text = 'Geert von Innstetten kam an. Herr von Innstetten und Herr Gieshübler sprachen.';
      const [kept] = validateEntries([entry('Geert von Innstetten', ['Herr von Innstetten', 'Herr Gieshübler'])], text, de);
      expect(kept.aliases).toEqual(['Herr von Innstetten']);
    });
  });

  describe('German lines', () => {
    const names: LineNames = { later: [], visible: [], lexicon: de };

    it('refuses a hedge and "the narrator" in German', () => {
      expect(lineProblem('Schwester oder Cousine von Effi', names)?.reason).toBe('hedged');
      expect(lineProblem('Freundin der Erzählerin', names)?.reason).toBe('narrator');
      expect(lineProblem('Schwester von Effi, lebt in Kessin', names)).toBeNull();
    });

    it('treats German placeholders as no line', () => {
      expect(isPlaceholder('Keine', de)).toBe(true);
      expect(isPlaceholder('Unbekannt.', de)).toBe(true);
      expect(isPlaceholder('Keine')).toBe(false);
    });
  });

  describe('German ties', () => {
    it('reads umlauts in names and leaves out titles and family words', () => {
      expect([...nameTokens(['Jörg', 'Frau von Briest', 'Tante Therese'], de)]).toEqual(['jörg', 'briest', 'therese']);
    });

    it('finds a quote whatever German quotation marks edge it', () => {
      const text = '„Wo ist meine Schwester?“, fragte Effi.';
      expect(findQuote('Wo ist meine Schwester?', text, de)).not.toBeNull();
      expect(findQuote('»Wo ist meine Schwester?«', text, de)).not.toBeNull();
    });

    it('treats a possessive before a German kin word as kinship', () => {
      expect(de.kinTitle.test('die Tante Therese kam')).toBe(true);
      expect(de.possessiveKin.test('ihre Tante Therese')).toBe(true);
      expect(de.possessiveKin.test('Effis Tante')).toBe(true);
      expect(de.possessiveKin.test('die Tante von Effi')).toBe(true);
      expect(de.familyWords.test('ist die Schwester von Effi')).toBe(true);
      expect(de.familyWords.test('ein großartiger Abend')).toBe(false);
      expect(de.elderTitle.aunt_or_uncle_of!.test('Tante Therese')).toBe(true);
      expect(de.elderTitle.grandparent_of!.test('Großmutter Briest')).toBe(true);
    });
  });
});

describe('German summaries and profiles', () => {
  const english =
    'Kip works as a barista at the smoothie shop and still lives with his parents, while he dreams of a career in history.';
  const german =
    'Kip arbeitet als Barista im Smoothie-Laden und wohnt noch bei seinen Eltern, während er von einer Laufbahn in der Geschichte träumt.';
  const names: LineNames = { later: [], visible: [], lexicon: de };

  it('asks for German in the prompts and the rewrites', () => {
    expect(summariesRequest('Kip lachte.', null, de).system).toContain('Write the summary in German.');
    expect(summariesRewriteRequest(english, 'is in English, not German', de).system).toContain('Write the summary in German.');
    expect(summariesRewriteRequest(english, 'is in English, not German', de).system).not.toContain('Keep the language');
    expect(profilesRequest('Kip lachte.', [], de).system).toContain('Write every profile in German.');
    expect(profilesRewriteRequest([], de).system).toContain('Write every profile in German.');
  });

  it('sends a summary or profile written in English back for a rewrite', () => {
    expect(summaryProblem(english, names)).toEqual({ reason: 'wrong-language', detail: 'is in English, not German' });
    expect(summaryProblem(german, names)).toBeNull();
    expect(profileProblem(english, names)?.reason).toBe('wrong-language');
    expect(profileProblem(german, names)).toBeNull();
  });

  it('leaves English books alone', () => {
    expect(summaryProblem(english, { later: [], visible: [] })).toBeNull();
  });
});

describe('German names', () => {
  it('counts a bare-s possessive as the name on the checklist', () => {
    const text = 'Paul kam spät. Er sah Pauls Wohnung und dachte an Pauls Vater. Später rief Anna an.';
    const candidates = nameCandidates(text, de);
    expect(candidates).toContain('Paul');
    expect(candidates).not.toContain('Pauls Wohnung');
    expect(candidates).not.toContain('Pauls Vater');
  });

  it('tells the model about the possessive and capitalised nouns', () => {
    const request = namesRequest({ title: 'Effi Briest', authors: [] }, 'Effi lachte.', de);
    expect(request.system.startsWith(NAMES_SYSTEM)).toBe(true);
    expect(request.system).toContain('Annas Zimmer');
    expect(request.system).toContain('when English would capitalise it too');
    expect(namesRequest({ title: 'X', authors: [] }, 'Jeff drove.').system).toBe(NAMES_SYSTEM);
  });
});

describe('German possessives in names', () => {
  const entry = (name: string, aliases: string[] = []): RawNameEntry => ({ name, aliases, kind: 'character', what: '' });

  it('drops the possessive forms of an entry\'s own names', () => {
    const text = 'Edward Cullen sah sie an. Edwards Augen waren schwarz. Edward Cullens Volvo stand dort.';
    const [checked] = validateEntries([entry('Edward', ['Edwards', 'Edward Cullens', 'Edward Cullen'])], text, de);
    expect(checked.aliases).toEqual(['Edward Cullen']);
  });

  it('turns a possessive name into the name when the passage uses that too', () => {
    const [checked] = validateEntries([entry('Anna Webers')], 'Sie stand vor Anna Webers Haus. Dann kam Anna Weber heraus.', de);
    expect(checked.name).toBe('Anna Weber');
  });

  it('keeps a family named in the plural', () => {
    const [checked] = validateEntries([entry('Cullens')], 'Die Cullens kamen spät. Edward Cullen lachte.', de);
    expect(checked.name).toBe('Cullens');
  });

  it('joins a name to the person first met only as its possessive', () => {
    const text = syntheticText([['Charlie mochte Harry Clearwaters Fisch.'], ['Harry Clearwater kam zu Besuch.']]);
    const names = syntheticNames(text, { c1p1: [['Charlie'], ['Harry Clearwaters']], c2p1: [['Harry Clearwater']] });
    const merge = mergeNames(text.passages, names, de);
    const harry = merge.entities.filter((entity) => entity.name.startsWith('Harry'));
    expect(harry.map((entity) => entity.name)).toEqual(['Harry Clearwater']);
  });
});
