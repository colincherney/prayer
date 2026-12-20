// review-content: the app's own AI (the OpenAI model that already screens prayer requests) reads the content that is
// built into the app (the verse bank, the postcards, the breath lines) and says which pieces do not stand up by
// themselves: a verse that starts in the middle of a thought, two postcards that tell the same story, a breath line
// cut in the wrong place.
//
// The app never calls this, and nothing here runs for the people who use the app. It is a proof-reader for whoever
// builds the app: run it after adding verses or postcards, read what it flags, and decide. It only reads and
// answers: it writes nothing to the database.
//
// What to read comes in the request ({"kind": "verses", "items": [{"id", "text"}]}) or, for the app's own content,
// from a file in the private bucket `app-data` ({"kind": "verses", "file": "review-verses.json"}). The three files
// are written by scripts/build-app-data.js into supabase/app-data/ and uploaded by hand. How to run it and
// read the answer is in supabase/SQL_CHANGES.md ("AI quests and the content proof-reader").
//
// Who may call it: only the database, with the service key, exactly as the notification functions are called. The
// gateway lets in anyone holding the app's public key, so the check below is what keeps strangers from spending the
// OpenAI credit. Which verse is shown on which day is not decided here: that is plain code on the phone
// (src/experiments/verses/pick.ts), which needs no AI, no network and costs nothing.
//
// This file stands alone (nothing imported from ../_shared) so that it can be pasted into the dashboard as one file.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MODEL = 'gpt-4o-mini';
/** Verses are judged one by one, this many to a request. */
const CHUNK = 40;
/** Requests to OpenAI at once. */
const AT_ONCE = 5;
const MAX_ITEMS = 800;
const BUCKET = 'app-data';
const MAX_TEXT = 700;

type Kind = 'verses' | 'postcards' | 'breath';
type Item = { id: string; text: string };
type Flag = { id: string; other: string; kind: string; why: string };

const KJV = 'The wording is the King James Bible: thee, thou, maketh, hath and the like are correct, never a mistake.';
const STRICT = 'Most items are fine. Flag only what you are sure of, at most 20 flags in all (the ones you are surest of), and name the item by its id exactly as given.';

const PROMPTS: Record<Kind, string> = {
  verses: `You proof-read short Bible passages for a Christian prayer app. Each one is shown to a reader by itself, with only its reference, to be read slowly or learned by heart. ${KJV}

Flag an item only for one of these:
- "fragment": shown alone, a reader cannot tell who or what it is about, because it begins or ends in the middle of a thought (for example it opens "And he shall be like" with no one named, or it never reaches a main clause).
- "note": it contains words that are not part of the passage, such as a printer's note about where a letter was written from, or an instruction to musicians.
- "unsuitable": shown alone it would confuse or disturb a reader who came to pray (a curse, a threat, a list of names).

Do not flag an item because it is short, old-fashioned, or begins with "And", "For", "But" or "Therefore" when its meaning is still clear. ${STRICT}

Respond with strict JSON only: {"flags":[{"id":"<id>","kind":"fragment|note|unsuitable","why":"<one short sentence>"}]}. An empty list is a valid answer.`,

  postcards: `You proof-read a pack of postcards for a Christian prayer app. Each card has a place (its id), a picture (one of: sea, hills, river, garden, desert, stars), a note written by a small pet companion travelling through places in the Bible, and a verse. The reader gets one card a day and should never feel they have had the same card before. ${KJV}

Compare every card with every other card, and flag:
- "same-story": two cards whose notes tell the same event, or use the same image, so that a reader would feel they had read it already. Give both ids.
- "same-place": one and the same place under two names (for example "Bethlehem" and "the city of David"). Give both ids. Two different spots by one sea, two hills, two gardens or two roads are different places and are never flagged.
- "mismatch": the note does not fit its place or its verse, or the picture clearly does not fit the place (a sea picture for a mountain top).
- "nonsense": a note that is unclear, unkind, or has a spelling or grammar mistake.

Cards that share only a mood (quiet, peaceful), a kind of scenery (the sea, the hills) or a subject (sheep, boats, bread) are not alike: the notes must describe the same moment. Two different moments of one Bible story, with different notes and verses, are not the same story. ${STRICT}

Respond with strict JSON only: {"flags":[{"id":"<id>","other":"<the other id, or empty>","kind":"same-story|same-place|mismatch|nonsense","why":"<one short sentence>"}]}. An empty list is a valid answer.`,

  breath: `You proof-read short prayer lines for a Christian prayer app. Each line is prayed in two halves: IN is said on the breath in, OUT on the breath out. ${KJV}

Flag:
- "duplicate": two lines that are nearly the same words. Give both ids.
- "bad-split": the IN half or the OUT half means nothing when it is said on its own breath, because the line is cut in the middle of a phrase. A half that completes the other, such as "which made heaven and earth", is a good split.
- "nonsense": a line that does not read as a prayer.

Two lines on the same theme in different words are not duplicates. ${STRICT}

Respond with strict JSON only: {"flags":[{"id":"<id>","other":"<the other id, or empty>","kind":"duplicate|bad-split|nonsense","why":"<one short sentence>"}]}. An empty list is a valid answer.`,
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

/** One request to the model. Returns the flags it gave, with only the ids that were sent. */
async function ask(apiKey: string, kind: Kind, items: Item[]): Promise<Flag[]> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      // (a whole pack answered in one go needs room: a cut-off answer is not JSON and the group is lost)
      max_tokens: 6000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: PROMPTS[kind] },
        { role: 'user', content: items.map(i => `id: ${i.id}\n${i.text}`).join('\n\n') },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenAI gave an empty answer');
  const parsed = JSON.parse(content) as { flags?: unknown };
  const known = new Set(items.map(i => i.id));
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 300) : '');
  const flags: Flag[] = [];
  for (const raw of Array.isArray(parsed.flags) ? parsed.flags : []) {
    if (!raw || typeof raw !== 'object') continue;
    const f = raw as Record<string, unknown>;
    const id = text(f.id);
    // The model is not trusted to name things: a flag for an id that was never sent is dropped.
    if (!known.has(id)) continue;
    const other = text(f.other);
    flags.push({ id, other: known.has(other) && other !== id ? other : '', kind: text(f.kind), why: text(f.why) });
  }
  return flags;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: 'server not configured' }, 500);

  // Only the database may ask: the caller must hold the service key, or the one the scheduler keeps.
  // (The same rule as supabase/functions/_shared/schedulerOnly.ts.)
  const authorization = req.headers.get('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  let allowed = !!token && token === SERVICE_KEY;
  if (token && !allowed) {
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const configured = await admin.from('notifications_config').select('service_role_key').eq('id', 1).maybeSingle();
    allowed = !configured.error && !!configured.data?.service_role_key && token === configured.data.service_role_key;
  }
  if (!allowed) return json({ error: 'unauthorized' }, 401);
  if (!OPENAI_API_KEY) return json({ error: 'OPENAI_API_KEY not set' }, 500);

  let body: { kind?: unknown; items?: unknown; file?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'the body is not JSON' }, 400);
  }
  if (body.items === undefined && typeof body.file === 'string') {
    if (!/^review-[a-z]+\.json$/.test(body.file)) return json({ error: 'file must be review-<name>.json' }, 400);
    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const file = await admin.storage.from(BUCKET).download(body.file);
    if (file.error || !file.data) return json({ error: `${body.file} is not in the ${BUCKET} bucket` }, 400);
    try {
      body.items = JSON.parse(await file.data.text());
    } catch {
      return json({ error: `${body.file} is not JSON` }, 400);
    }
  }
  const kind = body.kind as Kind;
  if (kind !== 'verses' && kind !== 'postcards' && kind !== 'breath') return json({ error: 'kind must be verses, postcards or breath' }, 400);
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > MAX_ITEMS) return json({ error: `items must be a list of 1 to ${MAX_ITEMS}` }, 400);
  const items: Item[] = [];
  const seen = new Set<string>();
  for (const raw of body.items) {
    const id = typeof raw?.id === 'string' ? raw.id.trim() : '';
    const text = typeof raw?.text === 'string' ? raw.text.trim() : '';
    if (!id || !text || id.length > 80 || text.length > MAX_TEXT || seen.has(id)) return json({ error: `a bad or repeated item: ${String(raw?.id).slice(0, 80)}` }, 400);
    seen.add(id);
    items.push({ id, text });
  }

  // Verses are judged one at a time, so they go in small groups. Postcards and breath lines are compared with one
  // another, so each pack goes whole.
  const groups: Item[][] = [];
  if (kind === 'verses') for (let i = 0; i < items.length; i += CHUNK) groups.push(items.slice(i, i + CHUNK));
  else groups.push(items);

  const flags: Flag[] = [];
  const failed: string[] = [];
  let checked = 0;
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, groups.length) }, async () => {
      while (next < groups.length) {
        const group = groups[next++];
        try {
          flags.push(...(await ask(OPENAI_API_KEY, kind, group)));
          checked += group.length;
        } catch (e) {
          // one group failing does not lose the rest: it is reported, so it can be sent again
          failed.push(`${group[0].id} to ${group[group.length - 1].id}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 400));
        }
      }
    }),
  );

  return json({ ok: failed.length === 0, kind, model: MODEL, checked, of: items.length, groups: groups.length, flags, failed });
});
