// ---------- Elements on the page ----------
const screens = document.querySelectorAll('.screen');
const navButtons = document.querySelectorAll('.bottom-nav button');
const profileForm = document.getElementById('profile-form');
const toast = document.getElementById('toast');
const dishList = document.getElementById('dish-list');
const searchBox = document.getElementById('search');
const fitOnly = document.getElementById('fit-only');

// ---------- Data ----------
let dishes = [];            // filled from data/dishes.json
const todayEaten = 1240;    // SAMPLE value: calories eaten so far today

// ---------- Navigation ----------
function showScreen(name) {
    screens.forEach(s => s.classList.toggle('active', s.id === name));
    navButtons.forEach(b => b.classList.toggle('active', b.dataset.screen === name));
}
navButtons.forEach(b => b.addEventListener('click', () => showScreen(b.dataset.screen)));

// ---------- User feedback ----------
function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---------- Profile: save and load ----------
const PROFILE_KEY = 'dietProfile';

function getChecked(name) {
    return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
        .map(input => input.value);
}

function readProfileFromForm() {
    return {
        calorieGoal: Number(document.getElementById('calorie-goal').value),
        healthGoal: document.querySelector('input[name="health-goal"]:checked').value,
        diets: getChecked('diet'),
        allergies: getChecked('allergy')
    };
}

function saveProfile(profile) { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); }

function loadProfile() {
    const saved = localStorage.getItem(PROFILE_KEY);
    return saved ? JSON.parse(saved) : null;
}

function fillForm(profile) {
    document.getElementById('calorie-goal').value = profile.calorieGoal;
    document.querySelector(`input[name="health-goal"][value="${profile.healthGoal}"]`).checked = true;
    document.querySelectorAll('input[name="diet"]').forEach(i => i.checked = profile.diets.includes(i.value));
    document.querySelectorAll('input[name="allergy"]').forEach(i => i.checked = profile.allergies.includes(i.value));
}

// ---------- AI recommendation (rule-based simulation) ----------
// Work out what to show for one dish, given the user's profile
function evaluateDish(dish, profile) {
    // Allergy risk: does the dish contain anything the user is allergic to?
    const allergyHits = dish.allergens.filter(a => profile.allergies.includes(a));
    // Diet match: the dish must have every diet tag the user chose
    const matchesDiet = profile.diets.every(d => dish.diets.includes(d));
    // Calories left today = goal minus what was already eaten
    const caloriesLeft = profile.calorieGoal - todayEaten;
    const fitsGoal = dish.calories <= caloriesLeft;
    return { dish, allergyHits, matchesDiet, fitsGoal };
}

// Build the list: remove diet mismatches, sort safe and fitting dishes first
function getRecommendations(profile, searchText, onlyFits) {
    return dishes
        .map(d => evaluateDish(d, profile))
        .filter(r => r.matchesDiet)                                     // hide dishes that break the diet
        .filter(r => !onlyFits || (r.fitsGoal && r.allergyHits.length === 0))
        .filter(r => (r.dish.name + ' ' + r.dish.restaurant).toLowerCase().includes(searchText.toLowerCase()))
        .sort((a, b) => {
            const scoreA = (a.allergyHits.length ? 2 : 0) + (a.fitsGoal ? 0 : 1);   // lower = better
            const scoreB = (b.allergyHits.length ? 2 : 0) + (b.fitsGoal ? 0 : 1);
            return scoreA - scoreB || a.dish.calories - b.dish.calories;
        });
}

// ---------- Drawing the Home screen ----------
function renderToday(profile) {
    const left = profile.calorieGoal - todayEaten;
    document.getElementById('today-text').textContent = `Today: ${todayEaten} of ${profile.calorieGoal} kcal`;
    const percent = Math.min(100, (todayEaten / profile.calorieGoal) * 100);
    const bar = document.getElementById('today-bar');
    bar.style.width = percent + '%';
    bar.classList.toggle('over', left < 0);   // red if over the goal
    document.getElementById('today-left').textContent =
        left >= 0 ? `${left} kcal left today.` : `${-left} kcal over your goal.`;
}

function renderDishes() {
    const profile = loadProfile();
    if (!profile || dishes.length === 0) return;   // nothing to show yet

    renderToday(profile);

    const results = getRecommendations(profile, searchBox.value, fitOnly.checked);

    // Short sentence explaining why these dishes appear
    const dietText = profile.diets.length ? profile.diets.join(', ') : 'any diet';
    document.getElementById('reco-note').textContent =
        `Based on your profile: ${dietText}, goal ${profile.calorieGoal} kcal.`;

    // Build one card per dish
    dishList.innerHTML = results.map(r => {
        const d = r.dish;
        const warn = r.allergyHits.length
            ? `<span class="badge warn">Contains ${r.allergyHits.join(', ')}</span>`
            : (r.fitsGoal ? '<span class="badge">Fits your goal</span>' : '<span class="badge">Over today\'s remaining calories</span>');
        return `
      <button class="dish-card ${r.allergyHits.length ? 'unsafe' : ''}" data-id="${d.id}">
        <span class="name">${d.name}</span>
        <span class="meta">${d.restaurant}</span>
        <span class="meta">${d.calories} kcal · P ${d.protein}g · C ${d.carbs}g · F ${d.fat}g</span>
        ${warn}
      </button>`;
    }).join('') || '<p class="note">No dishes match. Try changing the search or your profile.</p>';
}

// Tapping a card (dish detail screen is built in the next step)
dishList.addEventListener('click', event => {
    const card = event.target.closest('.dish-card');
    if (card) showToast('Dish detail screen comes in the next step');
});

// Redraw whenever the user types in search or changes the filter
searchBox.addEventListener('input', renderDishes);
fitOnly.addEventListener('change', renderDishes);

// ---------- Saving the profile ----------
profileForm.addEventListener('submit', event => {
    event.preventDefault();
    saveProfile(readProfileFromForm());
    showToast('Profile saved');
    renderDishes();          // refresh the recommendations with the new profile
    showScreen('home');
});

// ---------- Start ----------
// Load the dish data first, then decide which screen to show
fetch('data/dishes.json')
    .then(response => response.json())
    .then(data => {
        dishes = data;
        const savedProfile = loadProfile();
        if (savedProfile) {
            fillForm(savedProfile);
            renderDishes();
            showScreen('home');
        } else {
            showScreen('profile');
        }
    })
    .catch(() => showToast('Could not load dishes. Open the page with Live Server.'));