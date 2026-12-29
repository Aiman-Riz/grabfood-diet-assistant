// Get every screen and every menu button from the page
const screens = document.querySelectorAll('.screen');
const navButtons = document.querySelectorAll('.bottom-nav button');

// Show one screen by its id and hide the others
function showScreen(name) {
    // Add "active" to the matching screen, remove it from the rest
    screens.forEach(s => s.classList.toggle('active', s.id === name));
    // Highlight the matching menu button the same way
    navButtons.forEach(b => b.classList.toggle('active', b.dataset.screen === name));
}

// When a menu button is clicked, open the screen named in its data-screen
navButtons.forEach(b => b.addEventListener('click', () => showScreen(b.dataset.screen)));

// Start on the profile screen when the page first loads
showScreen('profile');