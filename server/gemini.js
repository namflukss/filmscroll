const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const STAGE_LABELS = {
  1: 'Stage 1: 4-6 Months (thin, smooth purées only, no lumps, no honey, no cow\'s milk, no added salt/sugar)',
  2: 'Stage 2: 6-8 Months (thicker purées and mashes, can include soft small lumps)',
  3: 'Stage 3: 8-10 Months (soft self-feeding finger foods, bite-sized, no choking hazards)',
  4: 'Stage 4: 10-12+ Months (toddler bites, minced family-style meals)'
};

const recipeSchema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    prepTime: { type: 'integer' },
    ingredients: { type: 'array', items: { type: 'string' } },
    instructions: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' }
  },
  required: ['name', 'ingredients', 'instructions']
};

async function generateRecipe({ ingredients, stage }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'מפתח ה-API של Gemini אינו מוגדר בשרת. יש להגדיר את GEMINI_API_KEY כדי להפעיל את שף ג\'מיני.'
    );
    err.code = 'NO_API_KEY';
    throw err;
  }

  const stageLabel = STAGE_LABELS[stage] || STAGE_LABELS[1];
  const prompt = `You are a pediatric nutrition-savvy co-cook helping a parent invent a safe, age-appropriate baby food recipe.

Available ingredients on hand: ${ingredients}

Target developmental stage: ${stageLabel}

Rules:
- Only suggest a recipe that is safe for this exact stage (texture, choking hazards, no honey under 12 months, no added salt/sugar under 12 months, no whole nuts, no choking-risk shapes).
- Prefer using the ingredients listed, but you may include a couple of common pantry staples (water, oats, olive oil) if needed.
- Keep instructions short and numbered.
- Return practical prep time in minutes.
- Respond entirely in Hebrew: the recipe name, tags, ingredients, instructions, and notes must all be written in Hebrew (natural, native-sounding Hebrew, not a literal translation).

Respond with a single safe, creative recipe.`;

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: recipeSchema,
      temperature: 0.8
    }
  };

  const url = `${API_BASE}/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`שגיאת Gemini API (${res.status}): ${text || res.statusText}`);
    err.code = 'GEMINI_ERROR';
    throw err;
  }

  const data = await res.json();
  const textOut = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOut) {
    throw new Error('Gemini החזיר תשובה ריקה.');
  }

  let parsed;
  try {
    parsed = JSON.parse(textOut);
  } catch (e) {
    throw new Error('התקבלה מ-Gemini תשובה שלא ניתן היה לפרש כ-JSON.');
  }

  return {
    name: parsed.name || 'מתכון בהמצאת בינה מלאכותית',
    tags: Array.isArray(parsed.tags) ? parsed.tags : ['ג׳מיני'],
    prepTime: Number.isFinite(parsed.prepTime) ? parsed.prepTime : null,
    ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
    instructions: Array.isArray(parsed.instructions) ? parsed.instructions : [],
    notes: parsed.notes || ''
  };
}

module.exports = { generateRecipe };
