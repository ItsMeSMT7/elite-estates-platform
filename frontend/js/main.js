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
        // In production: const response = await fetch('https://api.yourapp.com/properties');
        // For now, we simulate a backend response
        const mockData = [
            { id: 1, title: 'Skyline Premium Villa', loc: 'Beverly Hills, LA', price: 2500000, bhk: 4, sqft: 3200, type: 'villa', mode: 'buy', img: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=600&q=80' },
            { id: 2, title: 'Modern Studio Apt', loc: 'Brooklyn, NY', price: 3500, bhk: 1, sqft: 850, type: 'apartment', mode: 'rent', img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80' },
            { id: 3, title: 'Green Valley Estate', loc: 'Greenwich, CT', price: 3200000, bhk: 5, sqft: 4500, type: 'villa', mode: 'buy', img: 'https://images.unsplash.com/photo-1600585154340-be6199f7e009?auto=format&fit=crop&w=600&q=80' },
            { id: 4, title: 'Downtown Office', loc: 'Manhattan, NY', price: 12000, bhk: 0, sqft: 1200, type: 'office', mode: 'rent', img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80' },
            { id: 5, title: 'Luxury Penthouse', loc: 'Miami, FL', price: 1500000, bhk: 3, sqft: 2100, type: 'apartment', mode: 'buy', img: 'https://images.unsplash.com/photo-1600607687940-4e524cb35a3a?auto=format&fit=crop&w=600&q=80' }
        ];

        // Simulate network delay
        State.allProperties = await new Promise(resolve => setTimeout(() => resolve(mockData), 500));
        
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