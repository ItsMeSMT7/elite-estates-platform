/**
 * ELITE ESTATES - Admin Management Logic
 * Handles Dashboard data, Property CRUD, and Broker Auth
 */

// 1. CONFIGURATION & STATE
const ADMIN_TOKEN_KEY = 'elite_broker_session';
const STORAGE_KEY = 'elite_properties_db';

let adminState = {
    properties: [],
    stats: {
        total: 0,
        available: 0,
        sold: 0
    }
};

// 2. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    if (!checkAuth() && !window.location.pathname.includes('admin-login.html')) {
        window.location.href = 'admin-login.html';
        return;
    }

    // Initialize Dashboard or Forms
    if (document.getElementById('property-list')) {
        loadDashboard();
    }

    if (document.getElementById('propertyForm')) {
        setupFormHandler();
    }
});

// 3. AUTHENTICATION LOGIC
function checkAuth() {
    const session = localStorage.getItem(ADMIN_TOKEN_KEY);
    return session !== null;
}

function logout() {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    window.location.href = 'admin-login.html';
}

// 4. DATA MANAGEMENT (CRUD)
function getLocalData() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [
        { id: 101, title: 'Skyline Luxury Penthouse', loc: 'Manhattan, NY', price: '1,800,000', type: 'Buy', status: 'Available' },
        { id: 102, title: 'Modern Studio Apartment', loc: 'Brooklyn, NY', price: '3,500/mo', type: 'Rent', status: 'Rented' },
        { id: 103, title: 'Green Valley Estate', loc: 'Greenwich, CT', price: '3,200,000', type: 'Buy', status: 'Sold' }
    ];
}

function saveLocalData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// 5. DASHBOARD FUNCTIONS
async function loadDashboard() {
    adminState.properties = getLocalData();
    updateStats();
    renderAdminTable();
}

function renderAdminTable() {
    const tableBody = document.getElementById('property-list');
    if (!tableBody) return;

    tableBody.innerHTML = adminState.properties.map(prop => `
        <tr id="row-${prop.id}">
            <td>
                <div class="prop-info">
                    <div>
                        <span class="prop-name">${prop.title}</span>
                        <span class="prop-loc">📍 ${prop.loc}</span>
                    </div>
                </div>
            </td>
            <td>${prop.type}</td>
            <td style="font-weight: 600;">$${prop.price}</td>
            <td><span class="status-badge status-${prop.status.toLowerCase()}">${prop.status}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon btn-edit" onclick="editProperty(${prop.id})">✏️</button>
                    <button class="btn-icon btn-delete" onclick="deleteProperty(${prop.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function updateStats() {
    const totalEl = document.getElementById('stat-total');
    const availEl = document.getElementById('stat-avail');
    
    const total = adminState.properties.length;
    const avail = adminState.properties.filter(p => p.status === 'Available').length;

    if(totalEl) totalEl.innerText = total;
    if(availEl) availEl.innerText = avail;
}

// 6. ACTION HANDLERS
function deleteProperty(id) {
    if (confirm("Are you sure you want to remove this listing? This cannot be undone.")) {
        adminState.properties = adminState.properties.filter(p => p.id !== id);
        saveLocalData(adminState.properties);
        
        // UI Visual Feedback
        const row = document.getElementById(`row-${id}`);
        row.style.transform = "translateX(50px)";
        row.style.opacity = "0";
        
        setTimeout(() => {
            renderAdminTable();
            updateStats();
            showToast("Property deleted successfully", "success");
        }, 300);
    }
}

function setupFormHandler() {
    const form = document.getElementById('propertyForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Show Loading
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = "Processing...";
        submitBtn.disabled = true;

        // Collect Data
        const formData = new FormData(form);
        const newProperty = {
            id: Date.now(),
            title: formData.get('title') || "New Property",
            loc: formData.get('location') || "Unknown",
            price: formData.get('price'),
            type: formData.get('purpose') === 'sell' ? 'Buy' : 'Rent',
            status: 'Available'
        };

        // Simulate API call
        setTimeout(() => {
            const currentData = getLocalData();
            currentData.unshift(newProperty);
            saveLocalData(currentData);

            showToast("Property listed successfully!", "success");
            
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 1000);
        }, 1500);
    });
}

// 7. UI UTILITIES
function showToast(message, type = 'success') {
    // Create toast element if it doesn't exist
    let toast = document.getElementById('admin-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'admin-toast';
        toast.style.cssText = `
            position: fixed; bottom: 30px; right: 30px;
            background: ${type === 'success' ? '#10b981' : '#ef4444'};
            color: white; padding: 15px 25px; border-radius: 8px;
            box-shadow: 0 10px 15px rgba(0,0,0,0.1);
            z-index: 9999; transition: all 0.3s ease;
        `;
        document.body.appendChild(toast);
    }
    
    toast.innerText = message;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}