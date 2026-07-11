const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');

const store = require('./store');
const { generateRecipe } = require('./gemini');

const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

let state = store.load();

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast() {
  const payload = JSON.stringify({ type: 'state', data: state });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(payload);
  });
}

function persistAndBroadcast() {
  store.save(state);
  broadcast();
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'state', data: state }));
});

// ---- Full state ----
app.get('/api/state', (req, res) => {
  res.json(state);
});

// ---- Settings ----
app.put('/api/settings', (req, res) => {
  const { activeProfile } = req.body;
  if (activeProfile && !state.settings.profiles.includes(activeProfile)) {
    return res.status(400).json({ error: 'Unknown profile.' });
  }
  if (activeProfile) state.settings.activeProfile = activeProfile;
  persistAndBroadcast();
  res.json(state.settings);
});

// ---- Recipes ----
app.post('/api/recipes', (req, res) => {
  const { name, stage, ingredients, instructions, tags, prepTime, notes, createdBy, source } = req.body;
  if (!name || !stage || !Array.isArray(ingredients) || !Array.isArray(instructions)) {
    return res.status(400).json({ error: 'name, stage, ingredients[], instructions[] are required.' });
  }
  const recipe = {
    id: crypto.randomUUID(),
    name,
    stage: Number(stage),
    ingredients,
    instructions,
    tags: Array.isArray(tags) ? tags : [],
    prepTime: prepTime || null,
    notes: notes || '',
    createdBy: createdBy || state.settings.activeProfile,
    createdAt: new Date().toISOString(),
    source: source || 'custom'
  };
  state.recipes.push(recipe);
  persistAndBroadcast();
  res.status(201).json(recipe);
});

app.put('/api/recipes/:id', (req, res) => {
  const recipe = state.recipes.find((r) => r.id === req.params.id);
  if (!recipe) return res.status(404).json({ error: 'Recipe not found.' });
  const { name, stage, ingredients, instructions, tags, prepTime, notes } = req.body;
  if (name !== undefined) recipe.name = name;
  if (stage !== undefined) recipe.stage = Number(stage);
  if (ingredients !== undefined) recipe.ingredients = ingredients;
  if (instructions !== undefined) recipe.instructions = instructions;
  if (tags !== undefined) recipe.tags = tags;
  if (prepTime !== undefined) recipe.prepTime = prepTime;
  if (notes !== undefined) recipe.notes = notes;
  persistAndBroadcast();
  res.json(recipe);
});

app.delete('/api/recipes/:id', (req, res) => {
  const before = state.recipes.length;
  state.recipes = state.recipes.filter((r) => r.id !== req.params.id);
  if (state.recipes.length === before) return res.status(404).json({ error: 'Recipe not found.' });
  // also clean up any meal plan slots referencing this recipe
  Object.values(state.mealPlan).forEach((week) => {
    Object.values(week).forEach((day) => {
      Object.keys(day).forEach((mealType) => {
        if (day[mealType] && day[mealType].recipeId === req.params.id) {
          delete day[mealType];
        }
      });
    });
  });
  persistAndBroadcast();
  res.status(204).end();
});

// ---- Gemini Co-Cooker ----
app.post('/api/gemini/generate', async (req, res) => {
  const { ingredients, stage } = req.body;
  if (!ingredients || !stage) {
    return res.status(400).json({ error: 'ingredients and stage are required.' });
  }
  try {
    const recipe = await generateRecipe({ ingredients, stage: Number(stage) });
    res.json(recipe);
  } catch (err) {
    const status = err.code === 'NO_API_KEY' ? 501 : 502;
    res.status(status).json({ error: err.message });
  }
});

// ---- Weekly Meal Planner ----
// mealPlan shape: { [weekStart]: { [dayIso]: { breakfast, lunch, dinner, snacks: [...] } } }
app.put('/api/meal-plan/slot', (req, res) => {
  const { weekStart, day, mealType, assignment } = req.body;
  if (!weekStart || !day || !mealType) {
    return res.status(400).json({ error: 'weekStart, day and mealType are required.' });
  }
  if (!['breakfast', 'lunch', 'dinner', 'snacks'].includes(mealType)) {
    return res.status(400).json({ error: 'Invalid mealType.' });
  }
  state.mealPlan[weekStart] = state.mealPlan[weekStart] || {};
  state.mealPlan[weekStart][day] = state.mealPlan[weekStart][day] || {};

  if (assignment === null) {
    delete state.mealPlan[weekStart][day][mealType];
  } else {
    state.mealPlan[weekStart][day][mealType] = {
      id: crypto.randomUUID(),
      type: assignment.recipeId ? 'recipe' : 'custom',
      recipeId: assignment.recipeId || null,
      text: assignment.text || null
    };
  }
  persistAndBroadcast();
  res.json(state.mealPlan[weekStart]);
});

// ---- Grocery List ----
app.post('/api/grocery-list', (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items[] is required.' });
  }
  const added = items.map((item) => ({
    id: crypto.randomUUID(),
    name: typeof item === 'string' ? item : item.name,
    checked: false,
    fromRecipeId: (typeof item === 'object' && item.fromRecipeId) || null,
    fromRecipeName: (typeof item === 'object' && item.fromRecipeName) || null
  }));
  state.groceryList.push(...added);
  persistAndBroadcast();
  res.status(201).json(added);
});

app.put('/api/grocery-list/:id', (req, res) => {
  const item = state.groceryList.find((i) => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Item not found.' });
  if (req.body.checked !== undefined) item.checked = !!req.body.checked;
  if (req.body.name !== undefined) item.name = req.body.name;
  persistAndBroadcast();
  res.json(item);
});

app.delete('/api/grocery-list/:id', (req, res) => {
  const before = state.groceryList.length;
  state.groceryList = state.groceryList.filter((i) => i.id !== req.params.id);
  if (state.groceryList.length === before) return res.status(404).json({ error: 'Item not found.' });
  persistAndBroadcast();
  res.status(204).end();
});

app.delete('/api/grocery-list', (req, res) => {
  const { onlyChecked } = req.query;
  if (onlyChecked === 'true') {
    state.groceryList = state.groceryList.filter((i) => !i.checked);
  } else {
    state.groceryList = [];
  }
  persistAndBroadcast();
  res.status(204).end();
});

server.listen(PORT, () => {
  console.log(`Little Bites server running on http://localhost:${PORT}`);
});
