(() => {
  'use strict';

  // ---------- State ----------
  let state = { recipes: [], mealPlan: {}, groceryList: [], settings: { activeProfile: 'Mom', profiles: ['Mom', 'Dad', 'Nanny'] } };
  let activeTab = 'recipes';
  let stageFilter = 'all';
  let currentWeekStart = getMonday(new Date());
  let lastGeneratedRecipe = null;

  const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const MEAL_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
  const STAGE_LABELS = {
    1: 'Stage 1 · 4-6 Months',
    2: 'Stage 2 · 6-8 Months',
    3: 'Stage 3 · 8-10 Months',
    4: 'Stage 4 · 10-12+ Months'
  };

  // ---------- Helpers ----------
  function getMonday(d) {
    const date = new Date(d);
    const day = date.getDay();
    const diff = (day === 0 ? -6 : 1) - day; // shift Sunday to end of week
    date.setDate(date.getDate() + diff);
    date.setHours(0, 0, 0, 0);
    return date;
  }
  function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }
  function isoDate(date) {
    return date.toISOString().slice(0, 10);
  }
  function friendlyDate(date) {
    return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function linesToArray(text) {
    return text.split('\n').map((l) => l.trim()).filter(Boolean);
  }

  async function api(path, method = 'GET', body) {
    const res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      let msg = res.statusText;
      try {
        const data = await res.json();
        if (data.error) msg = data.error;
      } catch (e) {}
      throw new Error(msg);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  // ---------- WebSocket sync ----------
  function connectWs() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${location.host}/ws`);
    const statusEl = document.getElementById('connStatus');
    ws.addEventListener('open', () => statusEl.classList.replace('offline', 'online') || statusEl.classList.add('online'));
    ws.addEventListener('close', () => {
      statusEl.classList.remove('online');
      statusEl.classList.add('offline');
      setTimeout(connectWs, 2000);
    });
    ws.addEventListener('error', () => ws.close());
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.type === 'state') {
        state = msg.data;
        renderAll();
      }
    });
  }

  // ---------- Header: baby name + profile ----------
  function initHeader() {
    const nameInput = document.getElementById('babyNameInput');
    const savedName = localStorage.getItem('babyName') || '';
    nameInput.value = savedName;
    applyBabyName(savedName);
    nameInput.addEventListener('input', () => {
      localStorage.setItem('babyName', nameInput.value);
      applyBabyName(nameInput.value);
    });
  }
  function applyBabyName(name) {
    const title = document.getElementById('brandTitle');
    const subtitle = document.getElementById('brandSubtitle');
    if (name && name.trim()) {
      title.textContent = `${name.trim()}'s Kitchen`;
      subtitle.textContent = 'Little Bites · shared recipe book';
      document.title = `${name.trim()}'s Kitchen — Little Bites`;
    } else {
      title.textContent = 'Little Bites';
      subtitle.textContent = 'Set up your kitchen';
      document.title = 'Little Bites — Baby Recipes';
    }
  }

  function renderProfilePills() {
    const wrap = document.getElementById('profilePills');
    wrap.innerHTML = '';
    state.settings.profiles.forEach((p) => {
      const btn = document.createElement('button');
      btn.className = 'profile-pill' + (p === state.settings.activeProfile ? ' active' : '');
      btn.textContent = p;
      btn.addEventListener('click', async () => {
        try {
          await api('/api/settings', 'PUT', { activeProfile: p });
        } catch (e) {
          toast('Could not switch profile: ' + e.message);
        }
      });
      wrap.appendChild(btn);
    });
  }

  // ---------- Tabs ----------
  function initTabs() {
    document.getElementById('tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.tab');
      if (!btn) return;
      activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === btn));
      document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${activeTab}`));
    });
  }

  // ---------- Recipes ----------
  function initRecipeControls() {
    document.getElementById('stageFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('.stage-pill');
      if (!btn) return;
      stageFilter = btn.dataset.stage;
      document.querySelectorAll('.stage-pill').forEach((p) => p.classList.toggle('active', p === btn));
      renderRecipes();
    });
    document.getElementById('addRecipeBtn').addEventListener('click', () => openRecipeForm());
  }

  function recipeCardHtml(r) {
    return `
      <div class="recipe-card" data-id="${r.id}">
        <span class="stage-badge stage-${r.stage}">Stage ${r.stage}</span>
        <h3>${escapeHtml(r.name)}</h3>
        <div class="recipe-meta">${r.prepTime ? `⏱ ${r.prepTime} min · ` : ''}by ${escapeHtml(r.createdBy || 'Unknown')}</div>
        <div class="recipe-tags">${(r.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
        <div class="recipe-card-actions">
          <button class="btn btn-ghost btn-small view-recipe-btn">View</button>
          <button class="btn btn-ghost btn-small edit-recipe-btn">Edit</button>
          <button class="btn btn-ghost btn-small danger delete-recipe-btn">Delete</button>
        </div>
      </div>`;
  }

  function renderRecipes() {
    const grid = document.getElementById('recipeGrid');
    let list = state.recipes.slice().sort((a, b) => a.stage - b.stage || a.name.localeCompare(b.name));
    if (stageFilter !== 'all') list = list.filter((r) => String(r.stage) === stageFilter);
    if (list.length === 0) {
      grid.innerHTML = `<p class="muted">No recipes in this stage yet. Add one, or invent one with Gemini!</p>`;
      return;
    }
    grid.innerHTML = list.map(recipeCardHtml).join('');
    grid.querySelectorAll('.recipe-card').forEach((card) => {
      const id = card.dataset.id;
      const recipe = state.recipes.find((r) => r.id === id);
      card.querySelector('.view-recipe-btn').addEventListener('click', () => openRecipeDetail(recipe));
      card.querySelector('.edit-recipe-btn').addEventListener('click', () => openRecipeForm(recipe));
      card.querySelector('.delete-recipe-btn').addEventListener('click', () => deleteRecipe(recipe));
    });
  }

  async function deleteRecipe(recipe) {
    if (!confirm(`Delete "${recipe.name}"? This will also remove it from the meal planner.`)) return;
    try {
      await api(`/api/recipes/${recipe.id}`, 'DELETE');
      toast('Recipe deleted.');
    } catch (e) {
      toast('Could not delete: ' + e.message);
    }
  }

  function openRecipeDetail(recipe) {
    const backdrop = document.getElementById('recipeModalBackdrop');
    const modal = document.getElementById('recipeModal');
    modal.innerHTML = `
      <button class="close-x">✕</button>
      <span class="stage-badge stage-${recipe.stage}">Stage ${recipe.stage} · ${STAGE_LABELS[recipe.stage] || ''}</span>
      <h2>${escapeHtml(recipe.name)}</h2>
      <p class="muted small">${recipe.prepTime ? `⏱ ${recipe.prepTime} min · ` : ''}by ${escapeHtml(recipe.createdBy || 'Unknown')}</p>
      <div class="recipe-tags">${(recipe.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
      <h3>Ingredients</h3>
      <ul class="plain-list">${recipe.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      <h3>Instructions</h3>
      <ol class="plain-list">${recipe.instructions.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ol>
      ${recipe.notes ? `<h3>Notes</h3><p>${escapeHtml(recipe.notes)}</p>` : ''}
      <div class="modal-actions">
        <button class="btn btn-ghost" id="detailCloseBtn">Close</button>
      </div>`;
    modal.querySelector('.close-x').addEventListener('click', () => closeModal(backdrop));
    modal.querySelector('#detailCloseBtn').addEventListener('click', () => closeModal(backdrop));
    backdrop.classList.add('active');
  }

  function openRecipeForm(recipe) {
    const backdrop = document.getElementById('recipeModalBackdrop');
    const modal = document.getElementById('recipeModal');
    const isEdit = !!recipe;
    modal.innerHTML = `
      <button class="close-x">✕</button>
      <h2>${isEdit ? 'Edit Recipe' : 'Add a Recipe'}</h2>
      <form id="recipeForm">
        <label>Name<input type="text" name="name" required value="${isEdit ? escapeHtml(recipe.name) : ''}" /></label>
        <label>Stage
          <select name="stage">
            ${[1, 2, 3, 4].map((s) => `<option value="${s}" ${isEdit && recipe.stage === s ? 'selected' : ''}>${STAGE_LABELS[s]}</option>`).join('')}
          </select>
        </label>
        <label>Prep time (minutes)<input type="number" name="prepTime" min="0" value="${isEdit && recipe.prepTime ? recipe.prepTime : ''}" /></label>
        <label>Tags (comma separated)<input type="text" name="tags" value="${isEdit ? escapeHtml((recipe.tags || []).join(', ')) : ''}" /></label>
        <label>Ingredients (one per line)<textarea name="ingredients" rows="4" required>${isEdit ? escapeHtml(recipe.ingredients.join('\n')) : ''}</textarea></label>
        <label>Instructions (one per line)<textarea name="instructions" rows="4" required>${isEdit ? escapeHtml(recipe.instructions.join('\n')) : ''}</textarea></label>
        <label>Notes<textarea name="notes" rows="2">${isEdit ? escapeHtml(recipe.notes || '') : ''}</textarea></label>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="formCancelBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Recipe'}</button>
        </div>
      </form>`;
    modal.querySelector('.close-x').addEventListener('click', () => closeModal(backdrop));
    modal.querySelector('#formCancelBtn').addEventListener('click', () => closeModal(backdrop));
    modal.querySelector('#recipeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        name: fd.get('name').trim(),
        stage: Number(fd.get('stage')),
        prepTime: fd.get('prepTime') ? Number(fd.get('prepTime')) : null,
        tags: fd.get('tags') ? fd.get('tags').split(',').map((t) => t.trim()).filter(Boolean) : [],
        ingredients: linesToArray(fd.get('ingredients')),
        instructions: linesToArray(fd.get('instructions')),
        notes: fd.get('notes').trim(),
        createdBy: state.settings.activeProfile
      };
      try {
        if (isEdit) {
          await api(`/api/recipes/${recipe.id}`, 'PUT', payload);
          toast('Recipe updated.');
        } else {
          await api('/api/recipes', 'POST', payload);
          toast('Recipe added.');
        }
        closeModal(backdrop);
      } catch (err) {
        toast('Could not save: ' + err.message);
      }
    });
    backdrop.classList.add('active');
  }

  function closeModal(backdrop) {
    backdrop.classList.remove('active');
  }

  // ---------- Meal Planner ----------
  function initPlannerControls() {
    document.getElementById('prevWeekBtn').addEventListener('click', () => {
      currentWeekStart = addDays(currentWeekStart, -7);
      renderPlanner();
    });
    document.getElementById('nextWeekBtn').addEventListener('click', () => {
      currentWeekStart = addDays(currentWeekStart, 7);
      renderPlanner();
    });
  }

  function renderPlanner() {
    const weekKey = isoDate(currentWeekStart);
    const label = document.getElementById('weekLabel');
    label.textContent = `${friendlyDate(currentWeekStart)} – ${friendlyDate(addDays(currentWeekStart, 6))}`;

    const grid = document.getElementById('plannerGrid');
    grid.innerHTML = '';
    grid.appendChild(document.createElement('div')); // corner cell
    const days = Array.from({ length: 7 }, (_, i) => addDays(currentWeekStart, i));
    days.forEach((d) => {
      const cell = document.createElement('div');
      cell.className = 'planner-header-cell';
      cell.textContent = friendlyDate(d);
      grid.appendChild(cell);
    });

    const weekData = state.mealPlan[weekKey] || {};

    MEAL_TYPES.forEach((mealType) => {
      const rowLabel = document.createElement('div');
      rowLabel.className = 'planner-row-label';
      rowLabel.textContent = MEAL_LABELS[mealType];
      grid.appendChild(rowLabel);

      days.forEach((d) => {
        const dayKey = isoDate(d);
        const assignment = (weekData[dayKey] || {})[mealType];
        const cell = document.createElement('div');
        cell.className = 'planner-cell' + (assignment ? '' : ' empty');

        if (assignment) {
          const label = assignment.type === 'recipe'
            ? (state.recipes.find((r) => r.id === assignment.recipeId)?.name || '(deleted recipe)')
            : assignment.text;
          cell.innerHTML = `<span class="assignment-text">${escapeHtml(label)}</span>`;
          if (assignment.type === 'recipe' && assignment.recipeId) {
            const cartBtn = document.createElement('button');
            cartBtn.className = 'cart-btn';
            cartBtn.title = 'Add ingredients to grocery list';
            cartBtn.textContent = '🛒';
            cartBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              addRecipeIngredientsToGrocery(assignment.recipeId);
            });
            cell.appendChild(cartBtn);
          }
        } else {
          cell.textContent = '+';
        }

        cell.addEventListener('click', () => openAssignModal(weekKey, dayKey, mealType, assignment, `${friendlyDate(d)} · ${MEAL_LABELS[mealType]}`));
        grid.appendChild(cell);
      });
    });
  }

  function openAssignModal(weekStart, day, mealType, assignment, titleText) {
    const backdrop = document.getElementById('assignModalBackdrop');
    const modal = document.getElementById('assignModal');
    const recipeOptions = state.recipes
      .slice()
      .sort((a, b) => a.stage - b.stage || a.name.localeCompare(b.name))
      .map((r) => `<option value="${r.id}" ${assignment && assignment.recipeId === r.id ? 'selected' : ''}>Stage ${r.stage} · ${escapeHtml(r.name)}</option>`)
      .join('');
    const isCustom = assignment && assignment.type === 'custom';
    modal.innerHTML = `
      <button class="close-x">✕</button>
      <h2>${escapeHtml(titleText)}</h2>
      <form id="assignForm">
        <div class="radio-row">
          <label><input type="radio" name="mode" value="recipe" ${!isCustom ? 'checked' : ''}/> Saved recipe</label>
          <label><input type="radio" name="mode" value="custom" ${isCustom ? 'checked' : ''}/> Custom text</label>
        </div>
        <label id="recipeSelectWrap">Recipe
          <select name="recipeId">
            <option value="">— choose a recipe —</option>
            ${recipeOptions}
          </select>
        </label>
        <label id="customTextWrap">Custom food / note
          <input type="text" name="text" value="${isCustom ? escapeHtml(assignment.text || '') : ''}" placeholder="e.g. leftover mac & cheese" />
        </label>
        <div class="modal-actions">
          ${assignment ? '<button type="button" class="btn btn-ghost danger" id="clearSlotBtn">Clear slot</button>' : ''}
          <button type="button" class="btn btn-ghost" id="assignCancelBtn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>`;

    const form = modal.querySelector('#assignForm');
    const recipeWrap = modal.querySelector('#recipeSelectWrap');
    const customWrap = modal.querySelector('#customTextWrap');
    function syncMode() {
      const mode = form.querySelector('input[name="mode"]:checked').value;
      recipeWrap.style.display = mode === 'recipe' ? '' : 'none';
      customWrap.style.display = mode === 'custom' ? '' : 'none';
    }
    form.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', syncMode));
    syncMode();

    modal.querySelector('.close-x').addEventListener('click', () => closeModal(backdrop));
    modal.querySelector('#assignCancelBtn').addEventListener('click', () => closeModal(backdrop));
    const clearBtn = modal.querySelector('#clearSlotBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', async () => {
        try {
          await api('/api/meal-plan/slot', 'PUT', { weekStart, day, mealType, assignment: null });
          toast('Slot cleared.');
          closeModal(backdrop);
        } catch (e) {
          toast('Could not clear: ' + e.message);
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const mode = fd.get('mode');
      let payload;
      if (mode === 'recipe') {
        const recipeId = fd.get('recipeId');
        if (!recipeId) return toast('Pick a recipe first.');
        payload = { recipeId };
      } else {
        const text = fd.get('text').trim();
        if (!text) return toast('Enter a food name.');
        payload = { text };
      }
      try {
        await api('/api/meal-plan/slot', 'PUT', { weekStart, day, mealType, assignment: payload });
        toast('Meal planned.');
        closeModal(backdrop);
      } catch (err) {
        toast('Could not save: ' + err.message);
      }
    });

    backdrop.classList.add('active');
  }

  async function addRecipeIngredientsToGrocery(recipeId) {
    const recipe = state.recipes.find((r) => r.id === recipeId);
    if (!recipe) return toast('Recipe not found.');
    const items = recipe.ingredients.map((name) => ({ name, fromRecipeId: recipe.id, fromRecipeName: recipe.name }));
    try {
      await api('/api/grocery-list', 'POST', { items });
      toast(`Added ${items.length} ingredient(s) to your grocery list.`);
    } catch (e) {
      toast('Could not add to grocery list: ' + e.message);
    }
  }

  // ---------- Grocery List ----------
  function initGroceryControls() {
    document.getElementById('addGroceryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('groceryInput');
      const name = input.value.trim();
      if (!name) return;
      try {
        await api('/api/grocery-list', 'POST', { items: [name] });
        input.value = '';
      } catch (err) {
        toast('Could not add item: ' + err.message);
      }
    });
    document.getElementById('clearCheckedBtn').addEventListener('click', async () => {
      try {
        await api('/api/grocery-list?onlyChecked=true', 'DELETE');
      } catch (e) {
        toast('Could not clear: ' + e.message);
      }
    });
    document.getElementById('clearAllBtn').addEventListener('click', async () => {
      if (!confirm('Clear the entire grocery list?')) return;
      try {
        await api('/api/grocery-list', 'DELETE');
      } catch (e) {
        toast('Could not clear: ' + e.message);
      }
    });
  }

  function renderGrocery() {
    const list = document.getElementById('groceryList');
    if (state.groceryList.length === 0) {
      list.innerHTML = `<li class="muted" style="border:none;background:none;">Your list is empty. Add items manually or sync them from the meal planner.</li>`;
      return;
    }
    list.innerHTML = state.groceryList
      .map(
        (item) => `
        <li class="${item.checked ? 'checked' : ''}" data-id="${item.id}">
          <input type="checkbox" class="item-check" ${item.checked ? 'checked' : ''} />
          <span class="item-name">${escapeHtml(item.name)}${item.fromRecipeName ? `<div class="source-tag">from ${escapeHtml(item.fromRecipeName)}</div>` : ''}</span>
          <button class="item-delete" title="Remove">✕</button>
        </li>`
      )
      .join('');
    list.querySelectorAll('li[data-id]').forEach((li) => {
      const id = li.dataset.id;
      li.querySelector('.item-check').addEventListener('change', async (e) => {
        try {
          await api(`/api/grocery-list/${id}`, 'PUT', { checked: e.target.checked });
        } catch (err) {
          toast('Could not update: ' + err.message);
        }
      });
      li.querySelector('.item-delete').addEventListener('click', async () => {
        try {
          await api(`/api/grocery-list/${id}`, 'DELETE');
        } catch (err) {
          toast('Could not remove: ' + err.message);
        }
      });
    });
  }

  // ---------- Gemini Co-Cooker ----------
  function initCocooker() {
    document.getElementById('cocookerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ingredients = document.getElementById('cocookerIngredients').value.trim();
      const stage = document.getElementById('cocookerStage').value;
      if (!ingredients) return toast('List a few ingredients first.');
      const btn = document.getElementById('cocookerSubmitBtn');
      const resultEl = document.getElementById('cocookerResult');
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span>Inventing…`;
      resultEl.innerHTML = '';
      try {
        const recipe = await api('/api/gemini/generate', 'POST', { ingredients, stage });
        lastGeneratedRecipe = { ...recipe, stage: Number(stage) };
        resultEl.innerHTML = `
          <div class="recipe-card">
            <span class="stage-badge stage-${stage}">Stage ${stage}</span>
            <h3>${escapeHtml(recipe.name)}</h3>
            ${recipe.prepTime ? `<div class="recipe-meta">⏱ ${recipe.prepTime} min</div>` : ''}
            <div class="recipe-tags">${(recipe.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
            <h4>Ingredients</h4>
            <ul class="plain-list">${recipe.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
            <h4>Instructions</h4>
            <ol class="plain-list">${recipe.instructions.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ol>
            ${recipe.notes ? `<p class="muted small">${escapeHtml(recipe.notes)}</p>` : ''}
            <div class="recipe-card-actions">
              <button class="btn btn-primary" id="saveCocookerBtn">Save to Catalog</button>
            </div>
          </div>`;
        resultEl.querySelector('#saveCocookerBtn').addEventListener('click', saveCocookerRecipe);
      } catch (err) {
        resultEl.innerHTML = `<p class="muted">⚠️ ${escapeHtml(err.message)}</p>`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Invent a Recipe';
      }
    });
  }

  async function saveCocookerRecipe() {
    if (!lastGeneratedRecipe) return;
    try {
      await api('/api/recipes', 'POST', {
        ...lastGeneratedRecipe,
        createdBy: state.settings.activeProfile,
        source: 'gemini'
      });
      toast('Saved to your recipe catalog!');
    } catch (e) {
      toast('Could not save: ' + e.message);
    }
  }

  // ---------- Render all ----------
  function renderAll() {
    renderProfilePills();
    renderRecipes();
    renderPlanner();
    renderGrocery();
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', async () => {
    initHeader();
    initTabs();
    initRecipeControls();
    initPlannerControls();
    initGroceryControls();
    initCocooker();

    [document.getElementById('recipeModalBackdrop'), document.getElementById('assignModalBackdrop')].forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) closeModal(bd);
      });
    });

    try {
      state = await api('/api/state');
    } catch (e) {
      toast('Could not load data from server.');
    }
    renderAll();
    connectWs();
  });
})();
