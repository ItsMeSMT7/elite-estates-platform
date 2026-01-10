/**
 * ELITE ESTATES - Admin Management Logic
 * Handles Dashboard data, MongoDB CRUD, and Broker Auth
 */

// 1. CONFIGURATION & STATE
const ADMIN_TOKEN_KEY = 'elite_broker_session';

let adminState = {
    properties: [],
    stats: {
        total: 0,
        available: 0
    }
};

// 2. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    
    // Check if user is logged in
    if (!checkAuth() && !window.location.pathname.includes('admin-login.html')) {
        window.location.href = 'admin-login.html';
        return;
    }

    // Initialize Dashboard
    if (document.getElementById('property-list')) {
        loadDashboard();
    }

    // Initialize Form Handler
    const propForm = document.getElementById('add-property-form') || document.getElementById('propertyForm');
    if (propForm) {
        setupFormHandler(propForm);
    }
});

// 3. AUTHENTICATION LOGIC
function checkAuth() {
    return localStorage.getItem(ADMIN_TOKEN_KEY) !== null;
}

function logout() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    window.location.href = 'admin-login.html';
}

// 4. DATA MANAGEMENT (CRUD - CONNECTED TO MONGODB)
async function fetchPropertiesFromDB() {
    try {
        const response = await fetch('/api/properties');
        if (!response.ok) throw new Error('Failed to fetch');
        return await response.json();
    } catch (err) {
        console.error("Database Error:", err);
        return [];
    }
}

// 5. DASHBOARD FUNCTIONS
async function loadDashboard() {
    const properties = await fetchPropertiesFromDB();
    adminState.properties = properties;
    updateStats();
    renderAdminTable();
}

function renderAdminTable() {
    const tableBody = document.getElementById('property-list');
    if (!tableBody) return;

    tableBody.innerHTML = adminState.properties.map(prop => `
        <tr id="row-${prop._id}">
            <td>
                <div class="prop-info">
                    <div>
                        <span class="prop-name" style="display:block; font-weight:600;">${prop.title}</span>
                        <span class="prop-loc" style="font-size:0.85rem; color:#666;">📍 ${prop.location || prop.loc}</span>
                    </div>
                </div>
            </td>
            <td>${prop.purpose || prop.type}</td>
            <td style="font-weight: 600; color: #c5a059;">$${prop.price.toLocaleString()}</td>
            <td><span class="badge ${getStatusClass(prop.status || 'Available')}">${prop.status || 'Available'}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon" onclick="deleteProperty('${prop._id}')" style="cursor:pointer; border:none; background:none;">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function updateStats() {
    const totalEl = document.getElementById('stat-total');
    const availEl = document.getElementById('stat-avail');
    
    const total = adminState.properties.length;
    const avail = adminState.properties.filter(p => (p.status || 'Available') === 'Available').length;

    if(totalEl) totalEl.innerText = total;
    if(availEl) availEl.innerText = avail;
}

// 6. ACTION HANDLERS
async function deleteProperty(id) {
    if (confirm("Are you sure you want to remove this listing? This action is permanent in MongoDB.")) {
        try {
            const response = await fetch(`/api/properties/${id}`, { method: 'DELETE' });
            
            if (response.ok) {
                // UI Visual Feedback
                const row = document.getElementById(`row-${id}`);
                row.style.transform = "translateX(50px)";
                row.style.opacity = "0";
                row.style.transition = "all 0.3s ease";
                
                setTimeout(() => {
                    adminState.properties = adminState.properties.filter(p => p._id !== id);
                    renderAdminTable();
                    updateStats();
                    showToast("Property removed from Database", "success");
                }, 300);
            }
        } catch (err) {
            showToast("Error deleting property", "danger");
        }
    }
}

function setupFormHandler(form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = "Syncing with MongoDB...";
        submitBtn.disabled = true;

        const formData = new FormData(form);
        const propertyData = Object.fromEntries(formData);

        // Convert types for MongoDB
        propertyData.price = Number(propertyData.price);
        if(propertyData.sqft) propertyData.sqft = Number(propertyData.sqft);
        if(propertyData.bhk) propertyData.bhk = Number(propertyData.bhk);

        try {
            const response = await fetch('/api/properties/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(propertyData)
            });

            if (response.ok) {
                showToast("Listing published successfully!", "success");
                setTimeout(() => {
                    window.location.href = 'admin-dashboard.html';
                }, 1200);
            } else {
                throw new Error('Server rejected data');
            }
        } catch (err) {
            showToast("Failed to save property", "danger");
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// 7. UI UTILITIES
function getStatusClass(status) {
    const s = status.toLowerCase();
    if (s === 'available') return 'badge-success';
    if (s === 'rented') return 'badge-warning';
    return 'badge-danger';
}

function showToast(message, type = 'success') {
    let toast = document.getElementById('admin-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'admin-toast';
        document.body.appendChild(toast);
    }
    
    toast.innerText = message;
    toast.style.cssText = `
        position: fixed; bottom: 30px; right: 30px;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
        color: white; padding: 15px 25px; border-radius: 8px;
        box-shadow: 0 10px 15px rgba(0,0,0,0.1);
        z-index: 9999; display: block; animation: fadeIn 0.3s;
    `;
    
    setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

// Inside js/admin.js
const categorySelect = document.getElementById('prop-category');
const dynamicFields = document.getElementById('dynamic-fields');

categorySelect.addEventListener('change', (e) => {
    const value = e.target.value;
    let html = '';

    if (value === 'Flat') {
        html = `
            <label>BHK Type</label>
            <select name="bhk" required>
                <option value="1BHK">1 BHK</option>
                <option value="2BHK">2 BHK</option>
                <option value="3BHK">3 BHK</option>
                <option value="More">More</option>
            </select>`;
    } else if (value === 'Land') {
        html = `
            <label>Area Value</label>
            <input type="number" name="areaValue" required>
            <label>Unit</label>
            <select name="areaUnit">
                <option value="Gunta">Gunta</option>
                <option value="Acre">Acre</option>
            </select>`;
    }
    // Bungalows only need Price/Location which are standard fields
    dynamicFields.innerHTML = html;
});