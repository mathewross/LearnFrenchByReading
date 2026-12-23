// Plain-English grammar help. Turns the build's technical form notes ("subjonctif present (qu'il)")
// into everyday wording, and holds a small glossary with English examples.
// Each term: n = technical name, p = plain label, d = what it means, e = English example, fr / es = example in the language.
export const TERMS = {
  // parts of speech
  NOUN: { n: 'noun', p: 'a thing, person or place', d: 'A naming word: the thing, person, place or idea itself. In French and Spanish every noun is also masculine or feminine.', e: '“dog”, “Paris”, “happiness”', fr: 'le chien = the dog', es: 'el perro = the dog', g: 'basics' },
  VERB: { n: 'verb', p: 'an action or state', d: 'A doing or being word. It changes its ending to show who does it and when.', e: '“eat”, “is”, “went”', fr: 'il mange = he eats', es: 'ella come = she eats', g: 'basics' },
  ADJ: { n: 'adjective', p: 'a describing word', d: 'Describes a noun. In French and Spanish it usually comes after the noun and matches it in gender and number.', e: '“big”, “red”, “tired”', fr: 'une maison rouge = a red house', es: 'una casa roja = a red house', g: 'basics' },
  ADV: { n: 'adverb', p: 'how, when or where', d: 'Says how, when, where or how much something happens. It describes a verb, an adjective or another adverb.', e: '“quickly”, “often”, “very”', fr: 'il parle vite = he speaks quickly', es: 'habla rápido = he speaks quickly', g: 'basics' },
  PRON: { n: 'pronoun', p: 'a word that stands in for a noun', d: 'A short word used instead of a noun you have already mentioned.', e: '“he”, “her”, “it”, “who”', fr: 'je le vois = I see him/it', es: 'lo veo = I see him/it', g: 'basics' },
  DET: { n: 'determiner', p: 'a small word before a noun', d: 'A little word that comes before a noun to say which one or how many: the, a, my, this, some. “Article” (the/a) is the best-known kind.', e: '“the”, “a”, “my”, “some”', fr: 'la maison, ma maison', es: 'la casa, mi casa', g: 'basics' },
  PREP: { n: 'preposition', p: 'a position or link word', d: 'Links a noun to the rest of the sentence, often showing place, time or direction.', e: '“in”, “on”, “with”, “to”, “for”', fr: 'dans la boîte = in the box', es: 'en la caja = in the box', g: 'basics' },
  CONJ: { n: 'conjunction', p: 'a joining word', d: 'Joins words or whole sentences together.', e: '“and”, “but”, “because”, “if”', fr: 'et, mais, parce que', es: 'y, pero, porque', g: 'basics' },
  INTJ: { n: 'interjection', p: 'an exclamation', d: 'A word that stands alone to show a reaction or greeting.', e: '“hello!”, “oh!”, “ouch!”', fr: 'Bonjour !, Aïe !', es: '¡Hola!, ¡Ay!', g: 'basics' },
  EXPR: { n: 'expression', p: 'a fixed phrase', d: 'Several words that work together as one unit, so the meaning is not just the words added up.', e: '“by the way”, “at least”', fr: 'tout de suite = right away', es: 'de repente = suddenly', g: 'basics' },
  NUM: { n: 'number', p: 'a number', d: 'A counting word.', e: '“one”, “twenty”', fr: 'trois = three', es: 'tres = three', g: 'basics' },
  PROPN: { n: 'name', p: 'a name', d: 'The name of a person, place or brand. Not translated.', e: '“Paris”, “Anna”', fr: 'Paris', es: 'Madrid', g: 'basics' },
  AUX: { n: 'auxiliary verb', p: 'a helper verb', d: 'A short verb that helps another verb to form a tense. In English the helpers are “have” and “be” (and “will”, “do”). French uses avoir or être; Spanish uses haber.', e: 'I have eaten · she is going · they were told', fr: 'j’ai mangé = I have eaten / I ate', es: 'he comido = I have eaten', g: 'verbs' },
  gender: { n: 'grammatical gender', p: 'masculine or feminine', d: 'Every noun is masculine or feminine, even objects. English has no equivalent, so there is nothing to translate: learn the gender with the word, as it changes the little words around it (le/la, un/une, el/la) and the adjective endings.', e: '(English: just “the table”)', fr: 'le livre (m), la table (f)', es: 'el libro (m), la mesa (f)', g: 'nouns' },
  feminine: { n: 'feminine form', p: 'feminine ending', d: 'This is the feminine version of the word, used with a feminine noun (or a woman). Adjectives and past participles take an extra letter, usually an -e (French) or change -o to -a (Spanish).', e: '(English has no feminine forms: “tired” stays “tired”)', fr: 'fatigué → fatiguée', es: 'cansado → cansada', g: 'nouns' },
  plural: { n: 'plural', p: 'more than one', d: 'The “more than one” form. French and Spanish add -s (or -es) like English, but the articles and adjectives change too, and the French -s is usually silent.', e: '“book” → “books”', fr: 'un livre → des livres', es: 'un libro → unos libros', g: 'nouns' },
  elision: { n: 'elision', p: 'the vowel is dropped before a vowel', d: 'When the next word starts with a vowel (or silent h), the short word loses its vowel and takes an apostrophe, so the two flow together. English does the same in contractions.', e: '“I am” → “I’m”, “do not” → “don’t”', fr: 'le + arbre → l’arbre', es: '', g: 'nouns' },
  contraction: { n: 'contraction', p: 'two words merged into one', d: 'A preposition and the word “the” are fused. It is the same idea as English “don’t”, but obligatory.', e: '“cannot” → “can’t”', fr: 'de + le → du; à + le → au', es: 'de + el → del; a + el → al', g: 'nouns' },
  objpron: { n: 'object pronoun', p: 'a pronoun for who receives the action', d: 'A pronoun standing in for the person or thing the verb acts on. In French and Spanish it goes BEFORE the verb, which is the opposite of English.', e: '“I see him”, “she gave it to me”', fr: 'je le vois (lit. I him see)', es: 'lo veo (lit. him I see)', g: 'nouns' },
  relpron: { n: 'relative pronoun', p: 'who / which / that linking two parts', d: 'Links an extra detail to a noun, like English “who”, “which” or “that”. English often leaves it out (“the book I read”); French and Spanish never do.', e: '“the man who called”, “the book that I read”', fr: 'le livre que j’ai lu', es: 'el libro que leí', g: 'nouns' },
  inverted: { n: 'inversion', p: 'verb and subject swapped', d: 'The subject comes after the verb, as in a question or after a quote. English does it too: “said Anna”.', e: '“said the old man”, “Is she here?”', fr: '« Oui », dit-elle.', es: '— Sí —dijo ella.', g: 'verbs' },
  // verb forms
  present: { n: 'present tense', p: 'happening now / in general', d: 'Used for what is true now or happens regularly. The French/Spanish present covers both English “I eat” and “I am eating”. French and Spanish often use it where English says “will” for something planned.', e: '“she eats”, “she is eating”', fr: 'elle mange', es: 'ella come', g: 'tenses' },
  imperfect: { n: 'imperfect (imparfait / imperfecto)', p: 'the past as background: “was doing / used to”', d: 'A past tense for things that were ongoing, repeated or just scene-setting, with no clear start or end. Think “was ___ing” or “used to ___”. It describes the background; the preterite/passé composé reports the event that happened in front of it.', e: '“It was raining when I left.” “We used to swim every day.”', fr: 'il pleuvait = it was raining', es: 'llovía = it was raining', g: 'tenses' },
  preterite: { n: 'preterite (pretérito indefinido)', p: 'a finished past event', d: 'A Spanish past tense for a single, completed event: it happened and it’s over. It matches the simple English past.', e: '“I ate”, “she arrived”, “we left”', fr: '', es: 'comió = he ate; llegó = she arrived', g: 'tenses' },
  passesimple: { n: 'passé simple', p: 'a finished past event (storybook style)', d: 'A French past tense found in books, not in speech. It means the same as the everyday passé composé: a completed event. You only need to recognise it when reading.', e: '“he opened the door” (in a novel)', fr: 'il ouvrit la porte = he opened the door', es: '', g: 'tenses' },
  participle: { n: 'past participle', p: 'the “eaten / gone / finished” form', d: 'The form of a verb that English writes as “eaten”, “gone”, “opened”. With a helper (have) it makes the “I have eaten” type of past: in French, avoir or être + participle (the passé composé); in Spanish, haber + participle. It can also work like an adjective.', e: '“I have eaten”, “the door is closed”', fr: 'j’ai mangé = I have eaten / I ate', es: 'he comido = I have eaten', g: 'tenses' },
  ingform: { n: 'present participle / gerund', p: 'the “-ing” form', d: 'The “-ing” form of a verb. French uses it far less than English (usually after “en” for “while doing”). Spanish uses it with estar for “is doing”.', e: '“eating”, “while walking”', fr: 'en marchant = while walking', es: 'está comiendo = she is eating', g: 'tenses' },
  infinitive: { n: 'infinitive', p: 'the basic “to ___” form', d: 'The unconjugated name of a verb, as in a dictionary. It never says who or when. It follows verbs of wanting, being able to, going to and so on.', e: '“to eat”, “to go”', fr: 'manger = to eat; je veux manger = I want to eat', es: 'comer = to eat; quiero comer = I want to eat', g: 'tenses' },
  imperative: { n: 'imperative', p: 'a command or request', d: 'The form used to tell someone to do something. English uses the plain verb.', e: '“Eat!”, “Come here!”, “Let’s go!”', fr: 'mange ! = eat!', es: '¡come! = eat!', g: 'moods' },
  future: { n: 'future tense', p: 'will happen', d: 'The “will” tense, for what hasn’t happened yet. (Both languages also use “going to” + verb for the near future.)', e: '“she will eat”', fr: 'elle mangera', es: 'ella comerá', g: 'tenses' },
  conditional: { n: 'conditional', p: '“would …”', d: 'Says what would happen, or makes a polite request. It often goes with an “if” clause.', e: '“I would eat”, “Could you help me?”', fr: 'je mangerais = I would eat', es: 'comería = I would eat', g: 'moods' },
  subjunctive: { n: 'subjunctive', p: 'a wish / doubt / necessity form', d: 'A verb form (a “mood”) used when the action is not simply stated as fact but wished, doubted, needed or felt. It is triggered by certain words, e.g. “il faut que”, “je veux que”, “bien que”. English has almost lost it (“If I were you…”, “I suggest he be early”), so there is rarely a visible English clue: just learn the trigger phrases and the form that follows. Compare the ordinary “indicative” (below) for plain facts.', e: '“It’s vital that she be here.” “If I were rich…”', fr: 'il faut que tu viennes = you must come (lit. it’s necessary that you come)', es: 'quiero que vengas = I want you to come', g: 'moods' },
  indicative: { n: 'indicative', p: 'the normal “fact” mood', d: 'The everyday verb forms for stating or asking about facts: the present, the pasts and the future you have seen so far. When a teacher contrasts “indicative” with “subjunctive”, indicative just means “the normal way”.', e: '“She comes at six.”', fr: 'elle vient à six heures', es: 'ella viene a las seis', g: 'moods' },
};
export const GROUPS = [['basics', 'Types of word'], ['nouns', 'Nouns and little words'], ['tenses', 'Verb tenses and forms'], ['moods', 'Moods: command, would, wish']];

const PERSON = { je: 'I', yo: 'I', tu: 'you', tú: 'you', il: 'he / it', elle: 'she / it', 'il/elle': 'he / she / it', él: 'he', ella: 'she', 'él/ella': 'he / she', on: 'one / we', nous: 'we', nosotros: 'we', vous: 'you (formal or plural)', ils: 'they', elles: 'they', 'ils/elles': 'they', ellos: 'they', usted: 'you (formal)', ustedes: 'you (plural)', 'je/tu': 'I / you' };
const TENSES = [
  [/subjonctif|subjuntivo|subjunctive/i, 'subjunctive'], [/passé simple/i, 'passesimple'], [/imparfait|imperfecto/i, 'imperfect'],
  [/pretérito/i, 'preterite'], [/conditionnel|condicional/i, 'conditional'], [/futur/i, 'future'],
  [/present participle|gerundio/i, 'ingform'], [/past participle|participio/i, 'participle'], [/infinitive/i, 'infinitive'],
  [/imperative/i, 'imperative'], [/^present|^presente/i, 'present'],
];

// -> { chips: [{key, label}], person, rest } or null when the note is plain English already
export function explainNote(note) {
  if (!note) return null;
  const chips = []; let person = '';
  const tense = TENSES.find(([rx]) => rx.test(note));
  if (tense) {
    const key = tense[1];
    chips.push({ key, label: TERMS[key].p });
    const m = note.match(/\(([^)]*)\)/);
    if (m) {
      const who = m[1].replace(/^qu?e? ?/i, '').replace(/^qu'/, '').trim().toLowerCase();
      const hit = PERSON[who] || PERSON[who.split(' ')[0]];
      if (hit) person = (key === 'subjunctive' ? 'that ' : '') + hit;
    }
  }
  if (/auxiliary/i.test(note)) chips.push({ key: 'AUX', label: 'helper verb' });
  if (/feminine/i.test(note)) chips.push({ key: 'feminine', label: 'feminine form' });
  if (/plural/i.test(note) && !/\(some\)/.test(note)) chips.push({ key: 'plural', label: 'plural' });
  if (/before a vowel|before on|before il/i.test(note)) chips.push({ key: 'elision', label: 'shortened before a vowel' });
  if (/ \+ (le|les|el)\b|^de \+|^à \+|^a \+/i.test(note)) chips.push({ key: 'contraction', label: 'two words merged' });
  if (/object pronoun/i.test(note)) chips.push({ key: 'objpron', label: 'object pronoun' });
  if (/relative pronoun/i.test(note)) chips.push({ key: 'relpron', label: 'relative pronoun' });
  if (/inverted/i.test(note)) chips.push({ key: 'inverted', label: 'verb before subject' });
  const quote = note.match(/inverted: (".*")|: (".*")$/);
  return chips.length ? { chips, person, extra: quote ? (quote[1] || quote[2]) : '' } : null;
}

export function termCard(key, lang) {
  const t = TERMS[key]; if (!t) return '';
  const ex = lang === 'es' ? t.es : t.fr;
  const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<div class="tcard"><b>${e(t.n)}</b> · <span class="tplain">${e(t.p)}</span>
    <p>${e(t.d)}</p><p class="tex"><span>English</span> ${e(t.e)}</p>${ex ? `<p class="tex"><span>${lang === 'es' ? 'Spanish' : 'French'}</span> ${e(ex)}</p>` : ''}
    <a href="#/grammar" class="tlink">All grammar terms in plain English</a></div>`;
}
