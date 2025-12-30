const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
// const open = require('open'); // Requires: npm install open
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

// --- MongoDB Connection & Server Start ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB Atlas');
        
        app.listen(PORT, async () => {
            console.log(`🚀 Server running on port ${PORT}`);
            
            if (process.env.NODE_ENV !== 'production') {
                console.log(`🌐 Opening http://localhost:${PORT} in your browser...`);
                
                // FIX: Import the 'open' function dynamically inside the async block
                const { default: open } = await import('open');
                await open(`http://localhost:${PORT}`);
            }
        });
    })
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err);
        process.exit(1);
    });

// --- Property Schema ---
const propertySchema = new mongoose.Schema({
    title: { type: String, required: true },
    purpose: { type: String, required: true }, // Buy or Rent
    type: { type: String, required: true },
    bhk: Number,
    sqft: Number,
    price: { type: Number, required: true },
    location: String,
    description: String,
    images: [String], 
    createdAt: { type: Date, default: Date.now }
});

const Property = mongoose.model('Property', propertySchema);

// --- API ROUTES ---

// 1. Get All Properties (For Home Page)
app.get('/api/properties', async (req, res) => {
    try {
        const properties = await Property.find().sort({ createdAt: -1 });
        res.json(properties);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Add New Property (For Admin)
app.post('/api/properties/add', async (req, res) => {
    try {
        const newProperty = new Property(req.body);
        await newProperty.save();
        res.status(201).json({ message: 'Property Added Successfully' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 3. Delete Property
app.delete('/api/properties/:id', async (req, res) => {
    try {
        await Property.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted Successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- FRONTEND ROUTING ---
// Catch-all route to serve index.html for any non-API request
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});