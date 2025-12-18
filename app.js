const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const app = express(); 
const PORT = 3000;
const SECRET_KEY = 'rahasia_negara_api';

app.use(bodyParser.json());

//DATABASE SEMENTARA (ARRAY)
let users = [];       
let activities = [];  
let actId = 1;        

//KODE MIDDLEWARE
//Logger
const requestLogger = (req, res, next) => {
    console.log(`[LOG] Request ke: ${req.method} ${req.url}`);
    next();
};

//Auth Middleware
const authMiddleware = (req, res, next) => {
    const tokenHeader = req.headers.authorization;
    if (!tokenHeader) return res.status(401).json({ message: 'Mana tokennya?' });

    const token = tokenHeader.split(' ')[1];
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ message: 'Token gak valid!' });
        req.user = user;
        next();
    });
};

//Role Middleware 
const roleMiddleware = (roleYangDibolehkan) => {
    return (req, res, next) => {
        if (req.user.role !== roleYangDibolehkan) {
            return res.status(403).json({ message: 'Role tidak sesuai.' });
        }
        next();
    };
};

//Validation Middleware
const validateActivity = (req, res, next) => {
    const { title, description, date } = req.body;
    if (!title || !description || !date) {
        return res.status(400).json({ message: 'Data tidak lengkap!' });
    }
    next();
};

app.use(requestLogger); // Aktifkan logger

//KODE AUTENTIKASI

//Register
app.post('/register', (req, res) => {
    const { username, password, role } = req.body;
    if (role !== 'admin' && role !== 'mahasiswa') {
        return res.status(400).json({ message: 'Role harus admin/mahasiswa' });
    }
    users.push({ username, password, role }); 
    res.status(201).json({ message: 'Registrasi berhasil', data: { username, role } });
});

//Login
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        const token = jwt.sign({ username: user.username, role: user.role }, SECRET_KEY);
        res.json({ message: 'Login sukses!', token });
    } else {
        res.status(401).json({ message: 'Username/Password salah!' });
    }
});

//ROUTE LAINNYA (ACTIVITY)

//Get All (Perlu Login)
app.get('/activities', authMiddleware, (req, res) => {
    res.json(activities);
});

//Create (Admin Only)
app.post('/activities', authMiddleware, roleMiddleware('admin'), validateActivity, (req, res) => {
    const newAct = { id: actId++, ...req.body, peserta: [] };
    activities.push(newAct);
    res.status(201).json({ message: 'Kegiatan dibuat!', data: newAct });
});

//Join (Mahasiswa Only)
app.post('/activities/:id/join', authMiddleware, roleMiddleware('mahasiswa'), (req, res) => {
    const id = parseInt(req.params.id);
    const activity = activities.find(a => a.id === id);
    if (activity) {
        activity.peserta.push(req.user.username);
        res.json({ message: 'Berhasil join!' });
    } else {
        res.status(404).json({ message: 'Kegiatan tidak ada.' });
    }
});

// JALANKAN SERVER
app.listen(PORT, () => {
    console.log(`Server jalan di port ${PORT}`);
});