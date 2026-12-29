// ---------- Elements on the page ----------
const screens = document.querySelectorAll('.screen');
const navButtons = document.querySelectorAll('.bottom-nav button');
const profileForm = document.getElementById('profile-form');
const toast = document.getElementById('toast');

// ---------- Navigation ----------
// Show one screen by its id and hide the others
function showScreen(name) {
    screens.forEach(s => s.classList.toggle('active', s.id === name));
    navButtons.forEach(b => b.classList.toggle('active', b.dataset.screen === name));
}

navButtons.forEach(b => b.addEventListener('click', () => showScreen(b.dataset.screen)));

// ---------- User feedback ----------
// Show a short message at the bottom for 2.5 seconds
function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---------- Profile: save and load ----------
// The key name used to store the profile in the browser
const PROFILE_KEY = 'dietProfile';

// Return the values of all ticked checkboxes with a given name, as a list
function getChecked(name) {
    return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
        .map(input => input.value);
}

// Read the form and build one profile object
function readProfileFromForm() {
    return {
        calorieGoal: Number(document.getElementById('calorie-goal').value),
        healthGoal: document.querySelector('input[name="health-goal"]:checked').value,
        diets: getChecked('diet'),
        allergies: getChecked('allergy')
    };
}

// Save the profile (simulates saving to a cloud account)
function saveProfile(profile) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

// Load the saved profile, or null if there is none yet
function loadProfile() {
    const saved = localStorage.getItem(PROFILE_KEY);
    return saved ? JSON.parse(saved) : null;
}

// Fill the form with a saved profile so the user does not set it again
function fillForm(profile) {
    document.getElementById('calorie-goal').value = profile.calorieGoal;
    document.querySelector(`input[name="health-goal"][value="${profile.healthGoal}"]`).checked = true;
    document.querySelectorAll('input[name="diet"]').forEach(i => i.checked = profile.diets.includes(i.value));
    document.querySelectorAll('input[name="allergy"]').forEach(i => i.checked = profile.allergies.includes(i.value));
}

// When the form is submitted: save, give feedback, go to home
profileForm.addEventListener('submit', event => {
    event.preventDefault();               // stop the page from reloading
    saveProfile(readProfileFromForm());
    showToast('Profile saved');
    showScreen('home');
});

// ---------- Start ----------
const savedProfile = loadProfile();
if (savedProfile) {
    fillForm(savedProfile);               // returning user: restore their profile
    showScreen('home');                   // and skip straight to home
} else {
    showScreen('profile');                // new user: start with the profile form
}