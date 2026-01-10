/**
 * ELITE ESTATES - Core Logic
 * Handles property fetching, dynamic filtering, and UI rendering.
 */

// 1. STATE MANAGEMENT
const State = {
    allProperties: [],
    filteredProperties: [],
    filters: {
        mode: 'buy', // 'buy' or 'rent'
        type: 'all',
        bhk: 'all',
        maxPrice: Infinity
    }
};

// 2. DOM ELEMENTS
const DOM = {
    grid: document.getElementById('property-grid'),
    filterForm: document.querySelector('.filter-bar'),
    modeButtons: document.querySelectorAll('.tab-btn'),
    typeSelect: document.getElementById('property-type'),
    bhkSelect: document.getElementById('bhk'),
    priceInput: document.getElementById('budget')
};

// 3. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    
    // Auto-refresh properties every 30 seconds to show new additions
    setInterval(async () => {
        console.log('Auto-refreshing properties...');
        await loadProperties();
        applyFilters();
    }, 30000);
});

async function initApp() {
    console.log("Initializing Elite Estates Engine...");
    
    // Fetch initial data
    await loadProperties();
    
    // Set up event listeners
    setupEventListeners();
    
    // Initial Render
    applyFilters();
}

// 4. DATA FETCHING
async function loadProperties() {
    try {
        const response = await fetch('/api/properties');
        if (!response.ok) throw new Error('Failed to fetch properties');
        
        const properties = await response.json();
        
        // Transform MongoDB data to match the expected format
        State.allProperties = properties
            .filter(prop => !prop.status || prop.status === 'Available') // Only show available properties
            .map(prop => ({
                id: prop._id,
                title: prop.title,
                loc: prop.location,
                price: prop.price,
                bhk: prop.bhk || (prop.category === 'Flat' ? '3' : '0'),
                sqft: prop.areaValue || 1200,
                type: prop.category?.toLowerCase() || 'apartment',
                mode: prop.purpose?.toLowerCase() || 'buy',
                img: prop.images?.[0] || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80'
            }));
        
        console.log('Loaded properties from database:', State.allProperties.length);
        
    } catch (error) {
        console.error("Failed to load properties:", error);
        DOM.grid.innerHTML = `<p class="error">Unable to load properties. Please try again later.</p>`;
    }
}

// 5. FILTERING LOGIC
function setupEventListeners() {
    // Mode Toggle (Buy/Rent)
    DOM.modeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            DOM.modeButtons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            State.filters.mode = e.target.textContent.toLowerCase();
            applyFilters();
        });
    });

    // Dropdown & Input Filters
    if(DOM.typeSelect) DOM.typeSelect.addEventListener('change', (e) => { State.filters.type = e.target.value; applyFilters(); });
    if(DOM.bhkSelect) DOM.bhkSelect.addEventListener('change', (e) => { State.filters.bhk = e.target.value; applyFilters(); });
    if(DOM.priceInput) DOM.priceInput.addEventListener('input', (e) => { State.filters.maxPrice = e.target.value || Infinity; applyFilters(); });
}

function applyFilters() {
    State.filteredProperties = State.allProperties.filter(prop => {
        const matchMode = prop.mode === State.filters.mode;
        const matchType = State.filters.type === 'all' || State.filters.type === '' || prop.type === State.filters.type;
        const matchBHK = State.filters.bhk === 'all' || State.filters.bhk === '' || prop.bhk == State.filters.bhk;
        const matchPrice = prop.price <= State.filters.maxPrice;

        return matchMode && matchType && matchBHK && matchPrice;
    });

    renderProperties();
}

// 6. UI RENDERING
function renderProperties() {
    if (!DOM.grid) return;

    // Clear grid
    DOM.grid.innerHTML = '';

    if (State.filteredProperties.length === 0) {
        DOM.grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 50px;">
            <h3>No properties found matching your criteria.</h3>
        </div>`;
        return;
    }

    // Build and Inject Cards
    State.filteredProperties.forEach((prop, index) => {
        const card = createPropertyCard(prop, index);
        DOM.grid.appendChild(card);
    });
}

function createPropertyCard(prop, index) {
    const article = document.createElement('article');
    article.className = 're-card anim-fade';
    article.style.animationDelay = `${index * 0.1}s`; // Staggered entrance animation

    const formattedPrice = prop.mode === 'rent' 
        ? `$${prop.price.toLocaleString()}/mo` 
        : `$${prop.price.toLocaleString()}`;

    article.innerHTML = `
        <div class="re-badge">Verified</div>
        <div class="re-card-img">
            <img src="${prop.img}" alt="${prop.title}" loading="lazy">
        </div>
        <div class="re-card-content">
            <h3 class="card-title" style="font-family: 'Inter', sans-serif; font-size: 1.1rem; margin-bottom: 5px;">${prop.title}</h3>
            <p class="text-muted" style="font-size: 0.85rem; margin-bottom: 15px;">📍 ${prop.loc}</p>
            <div style="font-size: 1.3rem; font-weight: 800; color: #0f172a; margin-bottom: 15px;">${formattedPrice}</div>
            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding-top: 15px; border-top: 1px solid #eee;">
                <span>🛏️ ${prop.bhk > 0 ? prop.bhk + ' BHK' : 'Studio/Office'}</span>
                <span>📏 ${prop.sqft} sqft</span>
            </div>
            <a href="property.html?id=${prop.id}" class="btn btn-outline" style="width: 100%; margin-top: 15px;">View Details</a>
        </div>
    `;

    return article;
}

// 7. UTILITIES
function debounce(func, timeout = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => { func.apply(this, args); }, timeout);
    };
}

// Handle User Signup
const signupForm = document.getElementById('userSignupForm');

if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const userData = {
            name: document.getElementById('userName').value,
            email: document.getElementById('userEmail').value,
            phone: document.getElementById('userPhone').value
        };

        try {
            const response = await fetch('/api/user/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });

            const result = await response.json();

            if (result.success) {
                alert("Welcome! Your details have been shared with the broker.");
                signupForm.reset();
            } else {
                alert("Signup failed: " + result.message);
            }
        } catch (error) {
            console.error("Error during signup:", error);
            alert("Connection error. Please try again.");
        }
    });
}
// Toggle between Login and Signup tabs
document.getElementById('tab-signup').addEventListener('click', () => {
    document.getElementById('unified-login-form').style.display = 'none';
    document.getElementById('unified-signup-form').style.display = 'block';
});

// Handle Signup
document.getElementById('unified-signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        name: document.getElementById('signup-name').value,
        email: document.getElementById('signup-email').value,
        phone: document.getElementById('signup-phone').value,
        password: document.getElementById('signup-pass').value
    };

    const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });

    const result = await response.json();
    if (result.isExisting) {
        alert(result.message); // "You are already our customer..."
        document.getElementById('tab-login').click(); // Switch to login tab
    } else if (result.success) {
        alert("Welcome to Elite Estates!");
        location.reload();
    }
});

// Handle Login (Unified)
document.getElementById('unified-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('login-id').value;
    const password = document.getElementById('login-pass').value;

    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
    });

    const result = await response.json();
    if (result.success) {
        if (result.role === 'broker') {
            window.location.href = result.redirect; // Go to Admin Panel
        } else {
            window.location.href = result.redirect; // Stay on Main Page
        }
    } else {
        alert("Invalid login details.");
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const authTrigger = document.getElementById('auth-trigger');
    const authModal = document.getElementById('auth-modal');
    const closeModal = document.getElementById('close-auth');

    console.log("Auth System Initialized"); // Debugging: Check console

    if (authTrigger && authModal) {
        authTrigger.onclick = function(e) {
            e.preventDefault();
            console.log("Button Clicked!"); // Debugging
            authModal.classList.add('active');
        };
    } else {
        console.error("Missing elements: trigger or modal not found!");
    }

    if (closeModal) {
        closeModal.onclick = function() {
            authModal.classList.remove('active');
        };
    }

    // Close on background click
    window.onclick = function(event) {
        if (event.target == authModal) {
            authModal.classList.remove('active');
        }
    };
});


// Inside js/main.js
document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
});

function updateAuthUI() {
    const navCta = document.querySelector('.nav-cta');
    const userSession = JSON.parse(localStorage.getItem('user_data')); // Store name/role here on login

    if (userSession && userSession.name) {
        navCta.innerHTML = `
            <span class="welcome-msg" style="margin-right:15px; font-weight:600;">Welcome, ${userSession.name}</span>
            <button onclick="handleLogout()" class="btn-logout" style="cursor:pointer; padding:8px 15px; border-radius:5px; border:1px solid #0f172a;">Logout</button>
        `;
    }
}

function handleLogout() {
    localStorage.removeItem('user_data');
    localStorage.removeItem('elite_broker_session');
    window.location.href = 'index.html'; // Redirect to main page
}