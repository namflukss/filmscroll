(() => {
  'use strict';

  // ---------- State ----------
  let state = { recipes: [], mealPlan: {}, groceryList: [], settings: { activeProfile: 'אמא', profiles: ['אמא', 'אבא', 'מטפלת'] } };
  let activeTab = 'recipes';
  let stageFilter = 'all';
  let currentWeekStart = getWeekStart(new Date());
  let lastGeneratedRecipe = null;

  const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const MEAL_LABELS = { breakfast: 'ארוחת בוקר', lunch: 'ארוחת צהריים', dinner: 'ארוחת ערב', snacks: 'נשנושים' };
  const STAGE_LABELS = {
    1: 'שלב 1 · גילאי 4-6 חודשים',
    2: 'שלב 2 · גילאי 6-8 חודשים',
    3: 'שלב 3 · גילאי 8-10 חודשים',
    4: 'שלב 4 · גילאי 10-12+ חודשים'
  };

  // ---------- Helpers ----------
  function getWeekStart(d) {
    // Israeli week starts on Sunday
    const date = new Date(d);
    const day = date.getDay();
    date.setDate(date.getDate() - day);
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
    return date.toLocaleDateString('he-IL', { weekday: 'short', month: 'short', day: 'numeric' });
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
      title.textContent = `המטבח של ${name.trim()}`;
      subtitle.textContent = 'ביסים קטנים · ספר מתכונים משותף';
      document.title = `המטבח של ${name.trim()} — ביסים קטנים`;
    } else {
      title.textContent = 'ביסים קטנים';
      subtitle.textContent = 'הגדירו את המטבח שלכם';
      document.title = 'ביסים קטנים — מתכוני תינוקות';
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
          toast('לא ניתן להחליף פרופיל: ' + e.message);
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
        <span class="stage-badge stage-${r.stage}">שלב ${r.stage}</span>
        <h3>${escapeHtml(r.name)}</h3>
        <div class="recipe-meta">${r.prepTime ? `⏱ ${r.prepTime} דק׳ · ` : ''}מאת ${escapeHtml(r.createdBy || 'לא ידוע')}</div>
        <div class="recipe-tags">${(r.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
        <div class="recipe-card-actions">
          <button class="btn btn-ghost btn-small view-recipe-btn">צפייה</button>
          <button class="btn btn-ghost btn-small edit-recipe-btn">עריכה</button>
          <button class="btn btn-ghost btn-small danger delete-recipe-btn">מחיקה</button>
        </div>
      </div>`;
  }

  function renderRecipes() {
    const grid = document.getElementById('recipeGrid');
    let list = state.recipes.slice().sort((a, b) => a.stage - b.stage || a.name.localeCompare(b.name));
    if (stageFilter !== 'all') list = list.filter((r) => String(r.stage) === stageFilter);
    if (list.length === 0) {
      grid.innerHTML = `<p class="muted">אין עדיין מתכונים בשלב הזה. הוסיפו אחד, או המציאו אחד עם ג'מיני!</p>`;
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
    if (!confirm(`למחוק את "${recipe.name}"? הפעולה תסיר אותו גם מהתפריט השבועי.`)) return;
    try {
      await api(`/api/recipes/${recipe.id}`, 'DELETE');
      toast('המתכון נמחק.');
    } catch (e) {
      toast('לא ניתן למחוק: ' + e.message);
    }
  }

  function openRecipeDetail(recipe) {
    const backdrop = document.getElementById('recipeModalBackdrop');
    const modal = document.getElementById('recipeModal');
    modal.innerHTML = `
      <button class="close-x">✕</button>
      <span class="stage-badge stage-${recipe.stage}">שלב ${recipe.stage} · ${STAGE_LABELS[recipe.stage] || ''}</span>
      <h2>${escapeHtml(recipe.name)}</h2>
      <p class="muted small">${recipe.prepTime ? `⏱ ${recipe.prepTime} דק׳ · ` : ''}מאת ${escapeHtml(recipe.createdBy || 'לא ידוע')}</p>
      <div class="recipe-tags">${(recipe.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
      <h3>מרכיבים</h3>
      <ul class="plain-list">${recipe.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      <h3>הוראות הכנה</h3>
      <ol class="plain-list">${recipe.instructions.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ol>
      ${recipe.notes ? `<h3>הערות</h3><p>${escapeHtml(recipe.notes)}</p>` : ''}
      <div class="modal-actions">
        <button class="btn btn-ghost" id="detailCloseBtn">סגירה</button>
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
      <h2>${isEdit ? 'עריכת מתכון' : 'הוספת מתכון'}</h2>
      <form id="recipeForm">
        <label>שם<input type="text" name="name" required value="${isEdit ? escapeHtml(recipe.name) : ''}" /></label>
        <label>שלב
          <select name="stage">
            ${[1, 2, 3, 4].map((s) => `<option value="${s}" ${isEdit && recipe.stage === s ? 'selected' : ''}>${STAGE_LABELS[s]}</option>`).join('')}
          </select>
        </label>
        <label>זמן הכנה (בדקות)<input type="number" name="prepTime" min="0" value="${isEdit && recipe.prepTime ? recipe.prepTime : ''}" /></label>
        <label>תגיות (מופרדות בפסיקים)<input type="text" name="tags" value="${isEdit ? escapeHtml((recipe.tags || []).join(', ')) : ''}" /></label>
        <label>מרכיבים (שורה לכל פריט)<textarea name="ingredients" rows="4" required>${isEdit ? escapeHtml(recipe.ingredients.join('\n')) : ''}</textarea></label>
        <label>הוראות הכנה (שורה לכל שלב)<textarea name="instructions" rows="4" required>${isEdit ? escapeHtml(recipe.instructions.join('\n')) : ''}</textarea></label>
        <label>הערות<textarea name="notes" rows="2">${isEdit ? escapeHtml(recipe.notes || '') : ''}</textarea></label>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="formCancelBtn">ביטול</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'שמירת שינויים' : 'הוספת מתכון'}</button>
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
          toast('המתכון עודכן.');
        } else {
          await api('/api/recipes', 'POST', payload);
          toast('המתכון נוסף.');
        }
        closeModal(backdrop);
      } catch (err) {
        toast('לא ניתן לשמור: ' + err.message);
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
            ? (state.recipes.find((r) => r.id === assignment.recipeId)?.name || '(מתכון נמחק)')
            : assignment.text;
          cell.innerHTML = `<span class="assignment-text">${escapeHtml(label)}</span>`;
          if (assignment.type === 'recipe' && assignment.recipeId) {
            const cartBtn = document.createElement('button');
            cartBtn.className = 'cart-btn';
            cartBtn.title = 'הוספת מרכיבים לרשימת הקניות';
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
      .map((r) => `<option value="${r.id}" ${assignment && assignment.recipeId === r.id ? 'selected' : ''}>שלב ${r.stage} · ${escapeHtml(r.name)}</option>`)
      .join('');
    const isCustom = assignment && assignment.type === 'custom';
    modal.innerHTML = `
      <button class="close-x">✕</button>
      <h2>${escapeHtml(titleText)}</h2>
      <form id="assignForm">
        <div class="radio-row">
          <label><input type="radio" name="mode" value="recipe" ${!isCustom ? 'checked' : ''}/> מתכון שמור</label>
          <label><input type="radio" name="mode" value="custom" ${isCustom ? 'checked' : ''}/> טקסט חופשי</label>
        </div>
        <label id="recipeSelectWrap">מתכון
          <select name="recipeId">
            <option value="">— בחרו מתכון —</option>
            ${recipeOptions}
          </select>
        </label>
        <label id="customTextWrap">מאכל / הערה חופשית
          <input type="text" name="text" value="${isCustom ? escapeHtml(assignment.text || '') : ''}" placeholder="לדוגמה: שאריות פסטה מהערב" />
        </label>
        <div class="modal-actions">
          ${assignment ? '<button type="button" class="btn btn-ghost danger" id="clearSlotBtn">ניקוי משבצת</button>' : ''}
          <button type="button" class="btn btn-ghost" id="assignCancelBtn">ביטול</button>
          <button type="submit" class="btn btn-primary">שמירה</button>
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
          toast('המשבצת נוקתה.');
          closeModal(backdrop);
        } catch (e) {
          toast('לא ניתן לנקות: ' + e.message);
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
        if (!recipeId) return toast('בחרו מתכון קודם.');
        payload = { recipeId };
      } else {
        const text = fd.get('text').trim();
        if (!text) return toast('הזינו שם מאכל.');
        payload = { text };
      }
      try {
        await api('/api/meal-plan/slot', 'PUT', { weekStart, day, mealType, assignment: payload });
        toast('הארוחה תוכננה.');
        closeModal(backdrop);
      } catch (err) {
        toast('לא ניתן לשמור: ' + err.message);
      }
    });

    backdrop.classList.add('active');
  }

  async function addRecipeIngredientsToGrocery(recipeId) {
    const recipe = state.recipes.find((r) => r.id === recipeId);
    if (!recipe) return toast('המתכון לא נמצא.');
    const items = recipe.ingredients.map((name) => ({ name, fromRecipeId: recipe.id, fromRecipeName: recipe.name }));
    try {
      await api('/api/grocery-list', 'POST', { items });
      toast(`נוספו ${items.length} מרכיבים לרשימת הקניות.`);
    } catch (e) {
      toast('לא ניתן להוסיף לרשימת הקניות: ' + e.message);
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
        toast('לא ניתן להוסיף פריט: ' + err.message);
      }
    });
    document.getElementById('clearCheckedBtn').addEventListener('click', async () => {
      try {
        await api('/api/grocery-list?onlyChecked=true', 'DELETE');
      } catch (e) {
        toast('לא ניתן לנקות: ' + e.message);
      }
    });
    document.getElementById('clearAllBtn').addEventListener('click', async () => {
      if (!confirm('לנקות את כל רשימת הקניות?')) return;
      try {
        await api('/api/grocery-list', 'DELETE');
      } catch (e) {
        toast('לא ניתן לנקות: ' + e.message);
      }
    });
  }

  function renderGrocery() {
    const list = document.getElementById('groceryList');
    if (state.groceryList.length === 0) {
      list.innerHTML = `<li class="muted" style="border:none;background:none;">הרשימה שלכם ריקה. הוסיפו פריטים ידנית או סנכרנו אותם מהתפריט השבועי.</li>`;
      return;
    }
    list.innerHTML = state.groceryList
      .map(
        (item) => `
        <li class="${item.checked ? 'checked' : ''}" data-id="${item.id}">
          <input type="checkbox" class="item-check" ${item.checked ? 'checked' : ''} />
          <span class="item-name">${escapeHtml(item.name)}${item.fromRecipeName ? `<div class="source-tag">מתוך ${escapeHtml(item.fromRecipeName)}</div>` : ''}</span>
          <button class="item-delete" title="הסרה">✕</button>
        </li>`
      )
      .join('');
    list.querySelectorAll('li[data-id]').forEach((li) => {
      const id = li.dataset.id;
      li.querySelector('.item-check').addEventListener('change', async (e) => {
        try {
          await api(`/api/grocery-list/${id}`, 'PUT', { checked: e.target.checked });
        } catch (err) {
          toast('לא ניתן לעדכן: ' + err.message);
        }
      });
      li.querySelector('.item-delete').addEventListener('click', async () => {
        try {
          await api(`/api/grocery-list/${id}`, 'DELETE');
        } catch (err) {
          toast('לא ניתן להסיר: ' + err.message);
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
      if (!ingredients) return toast('רשמו כמה מרכיבים קודם.');
      const btn = document.getElementById('cocookerSubmitBtn');
      const resultEl = document.getElementById('cocookerResult');
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span>ממציא מתכון…`;
      resultEl.innerHTML = '';
      try {
        const recipe = await api('/api/gemini/generate', 'POST', { ingredients, stage });
        lastGeneratedRecipe = { ...recipe, stage: Number(stage) };
        resultEl.innerHTML = `
          <div class="recipe-card">
            <span class="stage-badge stage-${stage}">שלב ${stage}</span>
            <h3>${escapeHtml(recipe.name)}</h3>
            ${recipe.prepTime ? `<div class="recipe-meta">⏱ ${recipe.prepTime} דק׳</div>` : ''}
            <div class="recipe-tags">${(recipe.tags || []).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}</div>
            <h4>מרכיבים</h4>
            <ul class="plain-list">${recipe.ingredients.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
            <h4>הוראות הכנה</h4>
            <ol class="plain-list">${recipe.instructions.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ol>
            ${recipe.notes ? `<p class="muted small">${escapeHtml(recipe.notes)}</p>` : ''}
            <div class="recipe-card-actions">
              <button class="btn btn-primary" id="saveCocookerBtn">שמירה לקטלוג</button>
            </div>
          </div>`;
        resultEl.querySelector('#saveCocookerBtn').addEventListener('click', saveCocookerRecipe);
      } catch (err) {
        resultEl.innerHTML = `<p class="muted">⚠️ ${escapeHtml(err.message)}</p>`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'המצאת מתכון';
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
      toast('נשמר לקטלוג המתכונים שלכם!');
    } catch (e) {
      toast('לא ניתן לשמור: ' + e.message);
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
      toast('לא ניתן לטעון נתונים מהשרת.');
    }
    renderAll();
    connectWs();
  });
})();
