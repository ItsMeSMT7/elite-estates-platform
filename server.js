const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
// const open = require('open'); // Requires: npm install open
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(express.static(path.join(__dirname, 'frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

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
// Updated Property Schema
const propertySchema = new mongoose.Schema({
    title: { type: String, required: true },
    category: { type: String, enum: ['Flat', 'Land', 'Bungalow'], required: true },
    // Category specific fields
    bhk: { type: String }, // For Flats
    areaValue: { type: Number }, // For Land
    areaUnit: { type: String, enum: ['Gunta', 'Acre'] }, // For Land
    
    price: { type: Number, required: true },
    location: { type: String, required: true },
    images: [String], // Array of photo URLs
    purpose: { type: String, enum: ['Buy', 'Rent'] },
    status: { type: String, enum: ['Available', 'Sold', 'Rented'], default: 'Available' },
    createdAt: { type: Date, default: Date.now }
});

const Property = mongoose.model('Property', propertySchema);

// Admin/Broker Logout Helper (On client side, clear session and redirect)

// --- API ROUTES ---

// --- ADD THIS TO YOUR server.js ---

// 1. Hard-coded Broker Credentials
const BROKER_CREDENTIALS = {
    contact: "9876543210",
    password: "broker@password123"
};

// 2. Broker Login Route
app.post('/api/admin/login', (req, res) => {
    const { contact, password } = req.body;
    if (contact === BROKER_CREDENTIALS.contact && password === BROKER_CREDENTIALS.password) {
        res.json({ 
            success: true, 
            message: "Login Successful",
            redirect: '/admin-dashboard.html'
        });
    } else {
        res.status(401).json({ success: false, message: "Invalid Credentials" });
    }
});

// 3. User Lead Collection Route (User Login)
const leadSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    propertyId: mongoose.Schema.Types.ObjectId,
    createdAt: { type: Date, default: Date.now }
});
const Lead = mongoose.model('Lead', leadSchema);

app.post('/api/user/lead', async (req, res) => {
    try {
        const newLead = new Lead(req.body);
        await newLead.save();
        res.json({ success: true, message: "Lead captured" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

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
        const propertyData = req.body;
        
        // Handle base64 images - convert to files and store URLs
        if (propertyData.images && Array.isArray(propertyData.images)) {
            const imageUrls = [];
            
            for (let i = 0; i < propertyData.images.length; i++) {
                const base64Data = propertyData.images[i];
                
                if (base64Data.startsWith('data:image/')) {
                    // Extract image format and data
                    const matches = base64Data.match(/^data:image\/([a-zA-Z]*);base64,(.+)$/);
                    if (matches) {
                        const imageType = matches[1];
                        const imageBuffer = Buffer.from(matches[2], 'base64');
                        
                        // Generate unique filename
                        const timestamp = Date.now();
                        const filename = `property_${timestamp}_${i}.${imageType}`;
                        const filepath = path.join(uploadsDir, filename);
                        
                        // Save image to disk
                        fs.writeFileSync(filepath, imageBuffer);
                        
                        // Store relative URL
                        imageUrls.push(`/uploads/${filename}`);
                    }
                } else {
                    // If it's already a URL, keep it as is
                    imageUrls.push(base64Data);
                }
            }
            
            propertyData.images = imageUrls;
        }
        
        const newProperty = new Property(propertyData);
        const savedProperty = await newProperty.save();
        res.status(201).json({ 
            message: 'Property Added Successfully',
            property: savedProperty
        });
    } catch (err) {
        console.error('Error saving property:', err);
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

// 4. Update Property Status
app.put('/api/properties/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        console.log(`Updating property ${req.params.id} to status: ${status}`);
        
        // Validate status value
        const validStatuses = ['Available', 'Sold', 'Rented'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: 'Invalid status value' });
        }
        
        // Check if property exists first
        const existingProperty = await Property.findById(req.params.id);
        if (!existingProperty) {
            return res.status(404).json({ error: 'Property not found' });
        }
        
        const updatedProperty = await Property.findByIdAndUpdate(
            req.params.id, 
            { status }, 
            { new: true, runValidators: true }
        );
        
        console.log('Property updated successfully:', updatedProperty);
        
        res.json({ 
            message: 'Status Updated Successfully',
            property: updatedProperty
        });
    } catch (err) {
        console.error('Error updating status:', err);
        res.status(500).json({ error: err.message });
    }
});

// 4. Get Admin Users
app.get('/api/admin/users', async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- FRONTEND ROUTING ---
// Serve specific HTML files
app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'admin-dashboard.html'));
});

app.get('/admin-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'admin-login.html'));
});

app.get('/add-property.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'frontend', 'add-property.html'));
});

// Catch-all route to serve index.html for any other non-API request
app.get('*', (req, res) => {
    // Don't redirect API routes or specific admin pages
    if (req.path.startsWith('/api/') || req.path.includes('admin')) {
        return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// --- Updated User Schema ---
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    phone: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' } // Distinguishes from admin
});
const User = mongoose.model('User', userSchema);

// --- UNIFIED LOGIN ROUTE ---
app.post('/api/auth/login', async (req, res) => {
    const { identifier, password } = req.body;

    // Broker Check
    if (identifier === "9876543210" && password === "broker@password123") {
        return res.json({ 
            success: true, 
            role: 'broker', 
            name: 'Admin Broker', // Added this
            redirect: '/admin-dashboard.html' 
        });
    }

    // User Check
    try {
        const user = await User.findOne({ 
            $or: [{ email: identifier }, { phone: identifier }],
            password: password 
        });

        if (user) {
            res.json({ 
                success: true, 
                role: 'user', 
                name: user.name, // Send the real name from MongoDB
                redirect: '/index.html' 
            });
        } else {
            res.status(401).json({ success: false, message: "Invalid credentials" });
        }
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- SIGNUP ROUTE WITH DUPLICATE CHECK ---
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
        if (existingUser) {
            return res.status(409).json({ 
                success: false, 
                isExisting: true, 
                message: "You are already our customer. Please login using your email or phone." 
            });
        }

        const newUser = new User({ name, email, phone, password });
        await newUser.save();
        res.status(201).json({ success: true, message: "Signup successful" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});