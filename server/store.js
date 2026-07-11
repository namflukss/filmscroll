const fs = require('fs');
const path = require('path');
const { seedRecipes } = require('./seed');

const DATA_FILE = path.join(__dirname, 'data.json');

function defaultState() {
  return {
    recipes: seedRecipes(),
    mealPlan: {},
    groceryList: [],
    settings: {
      activeProfile: 'אמא',
      profiles: ['אמא', 'אבא', 'מטפלת']
    }
  };
}

function load() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = defaultState();
    save(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      recipes: parsed.recipes || [],
      mealPlan: parsed.mealPlan || {},
      groceryList: parsed.groceryList || [],
      settings: parsed.settings || { activeProfile: 'אמא', profiles: ['אמא', 'אבא', 'מטפלת'] }
    };
  } catch (err) {
    console.error('Failed to read data.json, starting fresh:', err.message);
    const initial = defaultState();
    save(initial);
    return initial;
  }
}

let writeQueue = Promise.resolve();
function save(state) {
  writeQueue = writeQueue.then(
    () =>
      new Promise((resolve, reject) => {
        fs.writeFile(DATA_FILE, JSON.stringify(state, null, 2), (err) => {
          if (err) reject(err);
          else resolve();
        });
      })
  );
  return writeQueue;
}

module.exports = { load, save };
