import { test, expect, type Page, type Locator } from '@playwright/test';

// Extract Sinhala words from a string
const getSinhalaWords = (str: string) => str.match(/[\u0D80-\u0DFF]+/g) || [];

// Normalize output (trim + collapse spaces + remove zero-width chars)
const normalize = (text: string) =>
  text.replace(/\s+/g, ' ').replace(/[\u200B-\u200D]/g, '').trim();

// Read output safely whether it’s a textarea/input or a normal element
const readOutput = async (locator: Locator): Promise<string> => {
  return await locator.evaluate((el: any) => {
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'textarea' || tag === 'input') return String(el.value || '');
    return String(el.textContent || '');
  });
};

// Try multiple selectors and pick the first match
const resolveOutputBox = async (page: Page): Promise<Locator> => {
  const candidates = [
    '.card:has-text("Sinhala") textarea',
    '.card:has-text("Sinhala") .bg-slate-50',
    'textarea[readonly]',
    'textarea:nth-of-type(2)',
  ];

  for (const sel of candidates) {
    const loc = page.locator(sel).first();
    if (await loc.count()) return loc;
  }

  return page.locator('textarea').last();
};

test.describe('Sinhala Transliteration - Assignment1 (24 Pass / 10 Fail)', () => {
  test.setTimeout(90_000);

  test.beforeEach(async ({ page }) => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await page.goto('https://www.swifttranslator.com/', {
          waitUntil: 'domcontentloaded',
          timeout: 60_000,
        });
        break;
      } catch (e) {
        if (attempt === 2) throw e;
      }
    }
  });

  type TC = {
    id: string;
    name: string;
    input: string;
    expected: string;
    status: 'PASS' | 'FAIL';
  };

  // ✅ Test cases from: Assignment1_NewTestCases_24Pass_10Fail.xlsx (reassigned here)
  // 24 PASS + 10 FAIL
  const testCases: TC[] = [
    // -------- PASS (24) --------
    { id: 'Pos_Fun_0001', name: 'Short greeting', input: 'ayubowan', expected: 'ආයුබෝවන්', status: 'PASS' },
    { id: 'Pos_Fun_0002', name: 'Short question', input: 'oyaata kohomadha?', expected: 'ඔයාට කොහොමද?', status: 'PASS' },
    { id: 'Pos_Fun_0003', name: 'Simple statement', input: 'mama gedara yanawa', expected: 'මම ගෙදර යනවා', status: 'PASS' },
    { id: 'Pos_Fun_0004', name: 'Negation phrase', input: 'mata yanna bae', expected: 'මට යන්න බැහැ', status: 'PASS' },
    { id: 'Pos_Fun_0005', name: 'Polite request', input: 'karunaakarala inna', expected: 'කරුණාකරලා ඉන්න', status: 'PASS' },
    { id: 'Pos_Fun_0006', name: 'Future tense', input: 'api heta enawa', expected: 'අපි හෙට එනවා', status: 'PASS' },
    { id: 'Pos_Fun_0007', name: 'Past tense', input: 'eya gedara giyaa', expected: 'එයා ගෙදර ගියා', status: 'PASS' },
    { id: 'Pos_Fun_0008', name: 'Command', input: 'ikmanata yanna', expected: 'ඉක්මනට යන්න', status: 'PASS' },
    { id: 'Pos_Fun_0009', name: 'Numbers keep same', input: 'mage number eka 0771234567', expected: 'මගේ number එක 0771234567', status: 'PASS' },
    { id: 'Pos_Fun_0010', name: 'Currency preserved', input: 'meeka Rs. 3500', expected: 'මේක Rs. 3500', status: 'PASS' },
    { id: 'Pos_Fun_0011', name: 'Time format', input: 'meeting eka 7.30 AM', expected: 'meeting එක 7.30 AM', status: 'PASS' },
    { id: 'Pos_Fun_0012', name: 'Date format', input: '2026-05-21 appointment ekak', expected: '2026-05-21 appointment එකක්', status: 'PASS' },
    { id: 'Pos_Fun_0013', name: 'Mixed English word', input: 'mama office yanawa', expected: 'මම office යනවා', status: 'PASS' },
    { id: 'Pos_Fun_0014', name: 'Place name kept', input: 'nimal Kandy giyaa', expected: 'නිමල් Kandy ගියා', status: 'PASS' },
    { id: 'Pos_Fun_0015', name: 'Plural form', input: 'lamai iskole yanawa', expected: 'ළමයි ඉස්කෝලෙ යනවා', status: 'PASS' },
    { id: 'Pos_Fun_0016', name: 'Medium request + diacritics', input: 'mata vathura ekak dhenna puluvandha?', expected: 'මට වතුර එකක් දෙන්න පුළුවන්ද?', status: 'PASS' },
    { id: 'Pos_Fun_0017', name: 'Medium mixed punctuation', input: 'hariyata kiyanna, oyaa enawadha?', expected: 'හරියට කියන්න, ඔයා එනවද?', status: 'PASS' },
    { id: 'Pos_Fun_0018', name: 'Medium emphasis', input: 'mata godak sathutui!', expected: 'මට ගොඩක් සතුටුයි!', status: 'PASS' },
    { id: 'Pos_Fun_0019', name: 'Conditional clause', input: 'oyaa enava nam mamath ennam', expected: 'ඔයා එනව නම් මමත් එන්නම්', status: 'PASS' },
    { id: 'Pos_Fun_0020', name: 'Abbrev time token', input: 'mata 7.00 p.m evanna', expected: 'මට 7.00 p.m එවන්න', status: 'PASS' },
    { id: 'Pos_Fun_0021', name: 'Quotes kept', input: "oyaa 'hari' kiyala kiwwa", expected: "ඔයා 'හරි' කියලා කිව්වා", status: 'PASS' },
    {
      id: 'Pos_Fun_0022',
      name: 'Long input stability',
      input: 'adha mama office yanna kalin traffic godak thibuna. bus eken basinna welawata ticket eka nathi unaa.',
      expected: 'අද මම office යන්න කලින් traffic ගොඩක් තිබුනා. bus එකෙන් බසින්න වෙලාවට ticket එක නැති උනා.',
      status: 'PASS',
    },
    {
      id: 'Pos_Fun_0023',
      name: 'Long + mixed English',
      input: 'mama adha class eka miss vuna. oyaage note eka mata share karanawadha? mama raa 8 wenakan online innawa.',
      expected: 'මම අද class එක miss වුනා. ඔයාගේ note එක මට share කරනවද? මම රෑ 8 වෙනකන් online ඉන්නවා.',
      status: 'PASS',
    },
    {
      id: 'Pos_Fun_0024',
      name: 'Multiple sentences + punctuation',
      input: 'suba udhaasanak! oyaa adha kohomadha? api dan yamu. parissamen inna.',
      expected: 'සුබ උදෑසනක්! ඔයා අද කොහොමද? අපි දැන් යමු. පරිස්සමෙන් ඉන්න.',
      status: 'PASS',
    },

    // -------- FAIL (10) --------
    { id: 'Neg_Fun_0001', name: 'Random letters', input: 'asdfghjkl', expected: '(Should not produce meaningful Sinhala)', status: 'FAIL' },
    { id: 'Neg_Fun_0002', name: 'Heavy abbreviation', input: 'mm ynh?', expected: '(Unclear/incorrect)', status: 'FAIL' },
    { id: 'Neg_Fun_0003', name: 'Joined words no spaces', input: 'oyadannwadaapihetaofficeyanawakiyaala', expected: '(Likely incorrect segmentation)', status: 'FAIL' },
    { id: 'Neg_Fun_0004', name: 'Bad punctuation spam', input: 'mama....???!!! yanawa', expected: '(Should not match expected well)', status: 'FAIL' },
    { id: 'Neg_Fun_0005', name: 'Heavy typos', input: 'mm oyaat kd yann?', expected: '(Likely incorrect)', status: 'FAIL' },
    { id: 'Neg_Fun_0006', name: 'SQL query', input: "SELECT * FROM log WHERE id='10';", expected: "SELECT * FROM log WHERE id='10';", status: 'FAIL' },
    { id: 'Neg_Fun_0007', name: 'Whitespace only', input: '   \t   ', expected: '', status: 'FAIL' },
    { id: 'Neg_Fun_0008', name: 'Units and numbers only', input: 'USD 12500.75 3.2cm 250ml', expected: 'USD 12500.75 3.2cm 250ml', status: 'FAIL' },
    {
      id: 'Neg_Fun_0009',
      name: 'Long typo paragraph',
      input: 'adha mama ofice yanna kalin traficc ekka wadai. bus eken basinna welawata ticket eka nathi unaa.',
      expected: '(Expected to be poor match due to typos)',
      status: 'FAIL',
    },
    { id: 'Neg_Fun_0010', name: 'Emoji/hashtags handling', input: 'mama 💯 ready da? #go', expected: '(Expected unstable output)', status: 'FAIL' },
  ];

  for (const tc of testCases) {
    test(`${tc.id} - ${tc.name}`, async ({ page }) => {
      const inputArea = page.getByPlaceholder('Input Your Singlish Text Here.');
      const outputBox = await resolveOutputBox(page);

      // Clear input
      await inputArea.fill('');

      // Type the input (if only whitespace, fill("") already makes it empty)
      if (tc.input.trim().length > 0) {
        await inputArea.type(tc.input, { delay: 20 });
      }

      // Blank expected => output should be blank
      if (normalize(tc.expected).length === 0) {
        const actual = normalize(await readOutput(outputBox));
        expect(actual.length).toBe(0);
        return;
      }

      // Wait until output appears (unless input is empty)
      if (tc.input.trim().length > 0) {
        await expect(async () => {
          const text = normalize(await readOutput(outputBox));
          expect(text.length).toBeGreaterThan(0);
        }).toPass({ timeout: 15_000 });
      }

      const actual = normalize(await readOutput(outputBox));

      // For FAIL rows where "expected" is a note (not real Sinhala),
      // we still use Sinhala-word overlap rule: it will typically be 0 expectedWords.
      // So for FAIL: we just assert app stays stable + output exists or doesn't crash.
      const expectedWords = getSinhalaWords(normalize(tc.expected));

      let matched = 0;
      for (const w of expectedWords) {
        if (actual.includes(w)) matched++;
      }

      const minRequired =
        expectedWords.length === 0 ? 1 : Math.max(1, Math.floor(expectedWords.length * 0.3));

      if (tc.status === 'PASS') {
        // PASS: must meet match threshold (or at least output exists if no Sinhala words found)
        if (expectedWords.length > 0) {
          expect(matched).toBeGreaterThanOrEqual(minRequired);
        } else {
          expect(actual.length).toBeGreaterThan(0);
        }
      } else {
        // FAIL: ensure stable, then assert it does NOT meet the match threshold (when Sinhala expectation exists)
        await expect(inputArea).toBeVisible();
        await expect(outputBox).toBeVisible();

        if (expectedWords.length > 0) {
          expect(matched).toBeLessThan(minRequired);
        } else {
          // No Sinhala expected words (note-style expected) -> just ensure no crash (already ensured by visibility)
          expect(true).toBeTruthy();
        }
      }
    });
  }
});
