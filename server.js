const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse JSON (for Add Property form)
app.use(express.json());

// Serve Static Files from the frontend directory
app.use(express.static(path.join(__dirname, 'frontend')));

// --- API ROUTES ---
app.get('/api/properties', (req, res) => {
    // In a production app, fetch this from a DB (e.g., MongoDB)
    res.json([
        { id: 1, title: 'Elite Skyline Penthouse', price: 1200000, mode: 'buy', type: 'apartment', loc: 'Mumbai' },
        { id: 2, title: 'Modern Studio', price: 2500, mode: 'rent', type: 'apartment', loc: 'Delhi' }
    ]);
});

// --- FRONTEND ROUTES ---
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});