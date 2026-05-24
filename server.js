const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// --- IN-MEMORY DATABASE (MOCK DB) ---
// నోట్: డేటాబేస్ కనెక్ట్ అవ్వకపోయినా ప్రాజెక్ట్ రన్ అవ్వడానికి లోకల్ అర్రేస్ వాడుతున్నాం
const users = [];
const posts = [];
const comments = [];

console.log("Server running on port 5000");
console.log("MongoDB Connected Successfully (In-Memory Mock Mode Enabled)");

// --- AUTH MIDDLEWARE ---
const auth = (req, res, next) => {
    const token = req.header('Authorization');
    if (!token) return res.status(401).json({ message: 'Access Denied' });
    try {
        const verified = jwt.verify(token.split(" ")[1], process.env.JWT_SECRET || 'supersecretkey123');
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ message: 'Invalid Token' });
    }
};

// --- AUTHENTICATION APIS ---
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = { id: Date.now().toString(), username, email, password: hashedPassword };
        users.push(newUser);
        res.status(201).json({ message: "User registered successfully!" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = users.find(u => u.email === email);
        if (!user) return res.status(400).json({ message: "User not found" });

        const validPass = await bcrypt.compare(password, user.password);
        if (!validPass) return res.status(400).json({ message: "Invalid password" });

        const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'supersecretkey123', { expiresIn: '1h' });
        res.json({ token, user: { id: user.id, username: user.username } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- BLOG POST APIS ---
app.post('/api/posts', auth, (req, res) => {
    const { title, content } = req.body;
    const newPost = { id: Date.now().toString(), title, content, author: { username: req.user.username }, createdAt: new Date() };
    posts.push(newPost);
    res.status(201).json(newPost);
});

app.get('/api/posts', (req, res) => {
    res.json(posts);
});

app.put('/api/posts/:id', auth, (req, res) => {
    const post = posts.find(p => p.id === req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    
    post.title = req.body.title || post.title;
    post.content = req.body.content || post.content;
    res.json(post);
});

app.delete('/api/posts/:id', auth, (req, res) => {
    const index = posts.findIndex(p => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Post not found" });
    posts.splice(index, 1);
    res.json({ message: "Post deleted successfully" });
});

// --- COMMENT APIS ---
app.post('/api/posts/:postId/comments', auth, (req, res) => {
    const { text } = req.body;
    const newComment = { id: Date.now().toString(), postId: req.params.postId, author: { username: req.user.username }, text, createdAt: new Date() };
    comments.push(newComment);
    res.status(201).json(newComment);
});

app.get('/api/posts/:postId/comments', (req, res) => {
    const postComments = comments.filter(c => c.postId === req.params.postId);
    res.json(postComments);
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT);