// Slow reading (flag slowReading): one short passage a day, read the old way (lectio divina) in four steps:
// read it, notice the words that stay with you, answer God about them, and rest.
// This file is the plain part: which passage today, how a verse is cut into lines, the steps, and what is kept.
// The words of scripture are not in here. They come from the app's own Bible, in the version you chose there.
// No imports: the tests load this file on its own.

export type Passage = {
  /** Written the way the app's Bible reads references: "John 15:4-9". */
  ref: string;
  /** One plain line on what the passage is. */
  about: string;
};

// Chosen to be short (two to eight verses), and numbered the same in the King James and the Catholic version.
// That is why there is only one psalm: most psalms are numbered differently between the two.
export const PASSAGES: Passage[] = [
  { ref: 'Matthew 11:28-30', about: 'Jesus offers rest to the weary.' },
  { ref: 'Isaiah 43:1-3', about: 'God calls you by name.' },
  { ref: 'John 15:4-9', about: 'The vine and the branches.' },
  { ref: 'Philippians 4:4-8', about: 'Rejoice, and do not be anxious.' },
  { ref: '1 Kings 19:11-13', about: 'Elijah hears a still, small voice.' },
  { ref: 'Luke 10:38-42', about: 'Martha is busy. Mary sits and listens.' },
  { ref: 'Romans 8:35-39', about: 'Nothing can separate us from the love of God.' },
  { ref: 'Psalm 1:1-3', about: 'A tree planted by the water.' },
  { ref: 'Mark 4:35-41', about: 'Jesus calms the storm.' },
  { ref: 'Lamentations 3:22-26', about: 'His mercies are new every morning.' },
  { ref: 'John 14:1-6', about: 'Do not be troubled. There is a place for you.' },
  { ref: '1 Corinthians 13:4-8', about: 'What love is like.' },
  { ref: 'Isaiah 40:28-31', about: 'Those who wait on the Lord find new strength.' },
  { ref: 'Luke 15:4-7', about: 'The shepherd goes after the one lost sheep.' },
  { ref: 'Matthew 6:26-30', about: 'The birds of the air and the lilies of the field.' },
  { ref: 'Ephesians 3:16-19', about: 'To know the love that is beyond knowing.' },
  { ref: 'Jeremiah 29:11-13', about: 'Plans for peace, and a promise to be found.' },
  { ref: 'John 10:11-15', about: 'The good shepherd knows his sheep.' },
  { ref: 'Colossians 3:12-15', about: 'Put on kindness, patience and love.' },
  { ref: 'Matthew 5:3-10', about: 'The Beatitudes.' },
  { ref: 'Deuteronomy 6:4-9', about: 'Love the Lord with all your heart.' },
  { ref: '2 Corinthians 12:7-10', about: 'Strength made perfect in weakness.' },
  { ref: 'Luke 24:28-32', about: 'On the road to Emmaus, their hearts burn.' },
  { ref: 'Hebrews 12:1-2', about: 'Run the race, looking to Jesus.' },
  { ref: 'Proverbs 3:5-8', about: 'Trust in the Lord with all your heart.' },
  { ref: 'John 1:1-5', about: 'In the beginning was the Word.' },
  { ref: '1 John 4:7-11', about: 'God is love.' },
  { ref: 'Luke 1:46-50', about: 'Mary’s song of praise.' },
  { ref: 'Ecclesiastes 3:1-8', about: 'A time for everything.' },
  { ref: 'Matthew 7:7-11', about: 'Ask, seek, knock.' },
  { ref: 'Isaiah 55:8-11', about: 'His word does not come back empty.' },
  { ref: 'James 1:2-5', about: 'Patience in trials, and wisdom for the asking.' },
  { ref: 'John 14:25-27', about: 'The peace Jesus leaves with his friends.' },
  { ref: 'Galatians 5:22-25', about: 'The fruit of the Spirit.' },
  { ref: 'Numbers 6:24-26', about: 'The blessing: the Lord bless you and keep you.' },
  { ref: 'Philippians 2:5-8', about: 'Christ humbled himself.' },
  { ref: '2 Corinthians 4:16-18', about: 'What is seen passes. What is unseen lasts.' },
  { ref: 'Revelation 21:3-5', about: 'God will wipe away every tear.' },
  { ref: 'Mark 10:13-16', about: 'Let the little children come.' },
  { ref: 'Joshua 1:8-9', about: 'Be strong and of good courage.' },
  { ref: 'Hebrews 4:14-16', about: 'Come boldly to the throne of grace.' },
  { ref: 'Micah 6:6-8', about: 'Do justly, love mercy, walk humbly.' },
  { ref: 'Romans 12:9-13', about: 'Love without pretending.' },
  { ref: '1 Peter 5:6-10', about: 'Cast all your care on him.' },
  { ref: 'Exodus 14:13-14', about: 'Stand still. The Lord will fight for you.' },
  { ref: 'John 21:15-17', about: 'Do you love me? Feed my sheep.' },
  { ref: 'Matthew 6:9-13', about: 'The Lord’s Prayer.' },
  { ref: '1 Thessalonians 5:16-18', about: 'Rejoice, pray, give thanks.' },
  { ref: 'Genesis 1:1-5', about: 'Let there be light.' },
  { ref: 'Genesis 28:15-17', about: 'Surely the Lord is in this place.' },
  { ref: 'Exodus 3:1-6', about: 'Moses at the burning bush.' },
  { ref: 'Exodus 33:12-14', about: 'My presence shall go with you.' },
  { ref: 'Deuteronomy 31:6-8', about: 'He will not fail you or forsake you.' },
  { ref: 'Ruth 1:15-18', about: 'Where you go, I will go.' },
  { ref: '1 Samuel 3:7-10', about: 'Speak, Lord. Your servant is listening.' },
  { ref: '1 Samuel 16:6-7', about: 'The Lord looks on the heart.' },
  { ref: '1 Kings 17:12-16', about: 'The jar of meal that did not run out.' },
  { ref: '2 Kings 6:15-17', about: 'Open his eyes, that he may see.' },
  { ref: 'Nehemiah 8:9-10', about: 'The joy of the Lord is your strength.' },
  { ref: 'Job 38:4-11', about: 'Where were you when I laid the earth’s foundations?' },
  { ref: 'Proverbs 2:1-6', about: 'Search for wisdom as for hidden treasure.' },
  { ref: 'Proverbs 4:20-23', about: 'Keep your heart with all diligence.' },
  { ref: 'Ecclesiastes 4:9-12', about: 'Two are better than one.' },
  { ref: 'Song of Solomon 2:10-13', about: 'Arise, my love. The winter is past.' },
  { ref: 'Isaiah 6:1-8', about: 'Here am I. Send me.' },
  { ref: 'Isaiah 9:6-7', about: 'Unto us a child is born.' },
  { ref: 'Isaiah 12:1-6', about: 'Water from the wells of salvation.' },
  { ref: 'Isaiah 25:6-9', about: 'He will swallow up death in victory.' },
  { ref: 'Isaiah 30:18-21', about: 'This is the way. Walk in it.' },
  { ref: 'Isaiah 35:1-6', about: 'The desert shall blossom as the rose.' },
  { ref: 'Isaiah 40:1-5', about: 'Comfort my people.' },
  { ref: 'Isaiah 40:9-11', about: 'He shall feed his flock like a shepherd.' },
  { ref: 'Isaiah 41:10-13', about: 'Fear not. I will hold your right hand.' },
  { ref: 'Isaiah 42:1-4', about: 'A bruised reed he will not break.' },
  { ref: 'Isaiah 43:18-21', about: 'Behold, I will do a new thing.' },
  { ref: 'Isaiah 49:13-16', about: 'Graven on the palms of his hands.' },
  { ref: 'Isaiah 53:3-6', about: 'He was wounded for our transgressions.' },
  { ref: 'Isaiah 55:1-3', about: 'Come to the waters, you who have no money.' },
  { ref: 'Isaiah 58:9-11', about: 'Like a watered garden.' },
  { ref: 'Isaiah 61:1-3', about: 'Beauty for ashes.' },
  { ref: 'Jeremiah 1:4-8', about: 'Before I formed you, I knew you.' },
  { ref: 'Jeremiah 17:7-8', about: 'A tree planted by the waters.' },
  { ref: 'Jeremiah 18:1-6', about: 'The potter and the clay.' },
  { ref: 'Jeremiah 31:31-34', about: 'A new covenant, written on the heart.' },
  { ref: 'Ezekiel 34:11-16', about: 'I myself will search for my sheep.' },
  { ref: 'Ezekiel 36:25-27', about: 'A new heart and a new spirit.' },
  { ref: 'Ezekiel 37:1-6', about: 'The valley of dry bones.' },
  { ref: 'Hosea 11:1-4', about: 'I taught Ephraim to walk.' },
  { ref: 'Hosea 14:4-7', about: 'I will be as the dew.' },
  { ref: 'Joel 2:12-13', about: 'Return with all your heart.' },
  { ref: 'Jonah 2:2-7', about: 'A prayer from the deep.' },
  { ref: 'Habakkuk 3:17-19', about: 'Yet I will rejoice in the Lord.' },
  { ref: 'Zephaniah 3:14-17', about: 'He will rejoice over you with singing.' },
  { ref: 'Matthew 5:13-16', about: 'Salt of the earth, light of the world.' },
  { ref: 'Matthew 5:43-48', about: 'Love your enemies.' },
  { ref: 'Matthew 6:5-8', about: 'Pray to your Father in secret.' },
  { ref: 'Matthew 6:19-21', about: 'Treasure in heaven.' },
  { ref: 'Matthew 6:31-34', about: 'Seek first the kingdom of God.' },
  { ref: 'Matthew 7:24-27', about: 'The house built on the rock.' },
  { ref: 'Matthew 8:5-10', about: 'Speak the word only.' },
  { ref: 'Matthew 9:35-38', about: 'Sheep without a shepherd.' },
  { ref: 'Matthew 13:44-46', about: 'The hidden treasure and the pearl.' },
  { ref: 'Matthew 14:25-31', about: 'Peter walks on the water.' },
  { ref: 'Matthew 16:24-26', about: 'Take up your cross and follow.' },
  { ref: 'Matthew 18:1-5', about: 'Become as little children.' },
  { ref: 'Matthew 18:21-22', about: 'Seventy times seven.' },
  { ref: 'Matthew 25:34-40', about: 'You did it unto me.' },
  { ref: 'Matthew 28:16-20', about: 'I am with you always.' },
  { ref: 'Mark 1:35-39', about: 'A solitary place, before day.' },
  { ref: 'Mark 2:1-5', about: 'Let down through the roof.' },
  { ref: 'Mark 5:27-34', about: 'She touched his garment.' },
  { ref: 'Mark 6:30-34', about: 'Come apart and rest a while.' },
  { ref: 'Mark 9:20-24', about: 'Lord, I believe. Help my unbelief.' },
  { ref: 'Mark 10:46-52', about: 'Blind Bartimaeus calls out.' },
  { ref: 'Mark 12:28-31', about: 'The first commandment of all.' },
  { ref: 'Mark 12:41-44', about: 'The widow’s two mites.' },
  { ref: 'Mark 14:32-36', about: 'In Gethsemane.' },
  { ref: 'Luke 1:35-38', about: 'Be it unto me according to your word.' },
  { ref: 'Luke 2:8-14', about: 'Good tidings of great joy.' },
  { ref: 'Luke 2:25-32', about: 'Simeon holds the child.' },
  { ref: 'Luke 4:16-21', about: 'Good news to the poor.' },
  { ref: 'Luke 5:4-11', about: 'Launch out into the deep.' },
  { ref: 'Luke 6:27-31', about: 'Do to others as you would have them do to you.' },
  { ref: 'Luke 6:36-38', about: 'Give, and it shall be given to you.' },
  { ref: 'Luke 10:30-37', about: 'The good Samaritan.' },
  { ref: 'Luke 11:9-13', about: 'Ask, and it shall be given you.' },
  { ref: 'Luke 12:32-34', about: 'Fear not, little flock.' },
  { ref: 'Luke 15:8-10', about: 'The woman and the lost coin.' },
  { ref: 'Luke 15:20-24', about: 'The father runs to meet his son.' },
  { ref: 'Luke 17:12-19', about: 'One came back to give thanks.' },
  { ref: 'Luke 18:9-14', about: 'The Pharisee and the publican.' },
  { ref: 'Luke 19:1-8', about: 'Zacchaeus comes down from the tree.' },
  { ref: 'Luke 23:39-43', about: 'Today you will be with me in paradise.' },
  { ref: 'Luke 24:1-6', about: 'He is not here, but is risen.' },
  { ref: 'John 1:9-14', about: 'The Word was made flesh.' },
  { ref: 'John 3:14-17', about: 'God so loved the world.' },
  { ref: 'John 4:10-14', about: 'Living water.' },
  { ref: 'John 6:32-35', about: 'I am the bread of life.' },
  { ref: 'John 8:31-36', about: 'The truth shall make you free.' },
  { ref: 'John 10:27-30', about: 'My sheep hear my voice.' },
  { ref: 'John 11:21-27', about: 'I am the resurrection and the life.' },
  { ref: 'John 11:32-36', about: 'Jesus wept.' },
  { ref: 'John 12:24-26', about: 'A grain of wheat falls into the ground.' },
  { ref: 'John 13:12-15', about: 'He washed their feet.' },
  { ref: 'John 13:34-35', about: 'A new commandment.' },
  { ref: 'John 15:11-15', about: 'I have called you friends.' },
  { ref: 'John 16:20-22', about: 'Your sorrow shall be turned into joy.' },
  { ref: 'John 16:32-33', about: 'Be of good cheer.' },
  { ref: 'John 17:20-23', about: 'That they all may be one.' },
  { ref: 'John 20:11-16', about: 'Mary at the tomb hears her name.' },
  { ref: 'John 20:24-29', about: 'Thomas: my Lord and my God.' },
  { ref: 'John 21:9-13', about: 'Breakfast on the shore.' },
  { ref: 'Acts 2:42-47', about: 'They broke bread with gladness.' },
  { ref: 'Acts 17:24-28', about: 'In him we live, and move, and have our being.' },
  { ref: 'Romans 5:1-5', about: 'Hope does not disappoint.' },
  { ref: 'Romans 8:14-17', about: 'We cry, Abba, Father.' },
  { ref: 'Romans 8:26-28', about: 'The Spirit helps our weakness.' },
  { ref: 'Romans 12:1-2', about: 'Be transformed by the renewing of your mind.' },
  { ref: '1 Corinthians 13:9-13', about: 'Now we see through a glass, darkly.' },
  { ref: '2 Corinthians 1:3-5', about: 'The God of all comfort.' },
  { ref: '2 Corinthians 4:6-9', about: 'Treasure in earthen vessels.' },
  { ref: '2 Corinthians 5:17-20', about: 'A new creature in Christ.' },
  { ref: '2 Corinthians 9:6-8', about: 'God loves a cheerful giver.' },
  { ref: 'Galatians 6:7-10', about: 'Do not grow weary in doing good.' },
  { ref: 'Ephesians 2:4-10', about: 'By grace you are saved.' },
  { ref: 'Ephesians 4:1-6', about: 'One Lord, one faith, one baptism.' },
  { ref: 'Ephesians 4:29-32', about: 'Be kind to one another.' },
  { ref: 'Philippians 1:3-6', about: 'He who began a good work in you.' },
  { ref: 'Philippians 3:12-14', about: 'Pressing toward the mark.' },
  { ref: 'Philippians 4:10-13', about: 'Content in whatever state.' },
  { ref: 'Colossians 1:15-20', about: 'The image of the invisible God.' },
  { ref: 'Colossians 3:1-4', about: 'Set your affection on things above.' },
  { ref: 'Hebrews 11:1-3', about: 'Faith, the evidence of things not seen.' },
  { ref: 'Hebrews 11:8-10', about: 'Abraham went out, not knowing where.' },
  { ref: 'Hebrews 13:5-8', about: 'I will never leave you.' },
  { ref: 'James 3:13-18', about: 'The wisdom that is from above.' },
  { ref: 'James 4:6-10', about: 'Draw near to God.' },
  { ref: 'James 5:13-16', about: 'Is any among you afflicted? Let him pray.' },
  { ref: '1 Peter 1:3-7', about: 'A living hope.' },
  { ref: '1 Peter 2:9-10', about: 'Called out of darkness into light.' },
  { ref: '1 John 1:5-9', about: 'God is light.' },
  { ref: '1 John 3:1-3', about: 'Behold what manner of love.' },
  { ref: '1 John 4:16-19', about: 'Perfect love casts out fear.' },
  { ref: 'Revelation 7:13-17', about: 'God shall wipe away all tears.' },
  { ref: 'Revelation 22:1-5', about: 'The river of the water of life.' },
];

/** A day written 'YYYY-MM-DD', as a count of days, so each day has the next passage. */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  const n = Math.floor(Date.UTC(y || 2026, (m || 1) - 1, d || 1) / 86400000);
  return Number.isFinite(n) ? n : 0;
}

/**
 * The passages in their written order, one a day. The screen no longer walks them this way: each phone goes through
 * them in a mixed-up order of its own (src/experiments/verses/pick.ts), and this is only what it shows for the moment
 * before that order has been read.
 */
export function passageAt(day: string, skip = 0): Passage {
  const n = PASSAGES.length;
  return PASSAGES[(((dayNumber(day) + skip) % n) + n) % n];
}

export type StepId = 'read' | 'notice' | 'answer' | 'rest';
export const STEPS: { id: StepId; name: string; ask: string; next: string }[] = [
  { id: 'read', name: 'Read', ask: 'Read it slowly. Then read it once more.', next: 'I have read it twice' },
  { id: 'notice', name: 'Notice', ask: 'Here it is again, a line at a time. Which line stays with you? Tap it.', next: 'Keep these words' },
  { id: 'answer', name: 'Answer', ask: 'Say something back to God about them. Write it, or only say it.', next: 'Amen' },
  { id: 'rest', name: 'Rest', ask: 'Now nothing. Stay a minute with what you were given.', next: 'Finish' },
];
/** How long the last step asks you to stay. */
export const REST_SECONDS = 60;

export type Verse = { number: number; text: string };
export type Line = { key: string; verse: number; text: string };

const wordCount = (s: string) => s.split(' ').filter(Boolean).length;

/**
 * Cuts verses into lines where a reader would take a breath: after a comma, a colon, a full stop. The mark stays with
 * the words before it. A piece of one or two words ("Yea," or "Amen.") is not left by itself: it joins its neighbour.
 */
export function linesOf(verses: Verse[]): Line[] {
  const out: Line[] = [];
  for (const v of verses) {
    const text = String(v.text ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const parts = text.match(/[^,;:.?!]+[,;:.?!]*[’”'")\]]*\s*|[,;:.?!]+\s*/g) ?? [text];
    const lines: string[] = [];
    for (const raw of parts) {
      const part = raw.trim();
      if (!part) continue;
      const last = lines[lines.length - 1];
      if (last !== undefined && (wordCount(last) < 3 || !/[A-Za-z]/.test(part))) lines[lines.length - 1] = `${last} ${part}`.replace(/ ([,;:.?!])/g, '$1');
      else lines.push(part);
    }
    if (lines.length > 1 && wordCount(lines[lines.length - 1]) < 3) {
      const tail = lines.pop() as string;
      lines[lines.length - 1] = `${lines[lines.length - 1]} ${tail}`;
    }
    lines.forEach((t, i) => out.push({ key: `${v.number}.${i}`, verse: v.number, text: t }));
  }
  return out;
}

/** A line as it is kept: without the comma or colon it ended on, or a bracket or quote mark left open around it. */
export function wordsOf(line: string): string {
  return line
    .replace(/^[‘“'"(\[]+/, '')
    .replace(/[,;:]+[’”'")\]]*$/, '')
    .replace(/[’”'")\]]+$/, m => (m.includes(')') || m.includes(']') ? '' : m))
    .trim();
}

/**
 * The lines you tapped, as one thing to keep, in the order they stand in the passage. Two lines that follow each
 * other are joined as they were printed, comma and all. Two from different places have "…" between them.
 */
export function wordsKept(lines: Line[], picked: string[]): string {
  const chosen = lines.map((line, at) => ({ line, at })).filter(x => picked.includes(x.line.key));
  return chosen
    .map((x, n) => {
      const next = chosen[n + 1];
      if (!next) return wordsOf(x.line.text);
      return next.at === x.at + 1 ? x.line.text.replace(/^[‘“'"(\[]+/, '') : `${wordsOf(x.line.text)} …`;
    })
    .join(' ');
}

/** What is kept from one reading: the day, the passage, the line that stayed, and what you said back (may be empty). */
export type Kept = { day: string; ref: string; words: string; said: string };
export const KEPT_KEY = 'saint.labs.reading';
export const KEPT_MAX = 200;
export const SAID_MAX = 400;

/** Reads the saved list, dropping anything that is not a whole entry. Newest first, as it was saved. */
export function readKeptWords(v: unknown): Kept[] {
  if (!Array.isArray(v)) return [];
  const out: Kept[] = [];
  for (const x of v) {
    if (typeof x !== 'object' || x === null) continue;
    const { day, ref, words, said } = x as Record<string, unknown>;
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    if (typeof ref !== 'string' || !ref || typeof words !== 'string' || !words.trim()) continue;
    out.push({ day, ref, words: words.trim().slice(0, 300), said: typeof said === 'string' ? said.trim().slice(0, SAID_MAX) : '' });
    if (out.length >= KEPT_MAX) break;
  }
  return out;
}

/** Adds a reading at the front. Reading the same passage again on the same day replaces what was kept from it. */
export function keep(list: Kept[], entry: Kept): Kept[] {
  const clean: Kept = { day: entry.day, ref: entry.ref, words: entry.words.trim(), said: entry.said.trim().slice(0, SAID_MAX) };
  return [clean, ...list.filter(k => !(k.day === clean.day && k.ref === clean.ref))].slice(0, KEPT_MAX);
}

/** Whether today's passage (not one you skipped on to) has been read today. */
export function readToday(list: Kept[], day: string): boolean {
  return list.some(k => k.day === day);
}

/** 'YYYY-MM-DD' as "14 December", or with the year when it is not this one. */
export function dayLabel(day: string, thisYear: number): string {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [y, m, d] = day.split('-').map(Number);
  const month = MONTHS[(m || 1) - 1] ?? MONTHS[0];
  return y === thisYear ? `${d} ${month}` : `${d} ${month} ${y}`;
}
