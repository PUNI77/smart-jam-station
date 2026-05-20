require('dotenv').config(); // <-- NEW: Unlocks the secret .env file!
const express = require('express');
const multer = require('multer');
const cors = require('cors'); 
const { exec } = require('child_process');
const path = require('path');
const mongoose = require('mongoose'); // <-- NEW: The database bridge

const app = express();
const port = 3001;

app.use(cors()); 
app.use(express.json()); // <-- NEW: Allows our server to read JSON data safely

// Open a "window" so the browser can download the audio files
app.use('/tracks', express.static(path.join(__dirname, 'separated/htdemucs/test_song')));

// NEW: Connect to MongoDB Atlas using the secret link!
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('📚 Connected to MongoDB Atlas!'))
  .catch((err) => console.error('Database connection error:', err));

// --- NEW: THE DATABASE BLUEPRINT ---
const SongSchema = new mongoose.Schema({
    songName: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    tracks: {
        vocals: String,
        drums: String,
        bass: String,
        other: String
    }
});

// This creates a 'songs' collection inside your cloud database
const Song = mongoose.model('Song', SongSchema);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, './'),
    filename: (req, file, cb) => cb(null, 'test_song.mp3')
});
const upload = multer({ storage: storage });

app.post('/api/upload', upload.single('audio'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded.');
    
    // Capture the original name of the uploaded song
    const originalName = req.file.originalname || 'Unknown Track';
    console.log(`🎸 File received: "${originalName}"! Starting AI...`);

    exec('python3 separate.py', async (error, stdout, stderr) => {
        if (error) {
            console.error(`Error: ${error.message}`);
            return res.status(500).send('Failed to separate tracks.');
        }
        console.log('✅ Separation Complete!');
        
        const trackLinks = {
            vocals: 'http://127.0.0.1:3001/tracks/vocals.wav',
            drums: 'http://127.0.0.1:3001/tracks/drums.wav',
            bass: 'http://127.0.0.1:3001/tracks/bass.wav',
            other: 'http://127.0.0.1:3001/tracks/other.wav'
        };

        try {
            // --- NEW: SAVE TO MONGODB ATLAS ---
            const newSong = new Song({
                songName: originalName,
                tracks: trackLinks
            });
            
            await newSong.save();
            console.log('💾 Successfully saved track paths to MongoDB Cloud!');

            // Send response back to React frontend
            res.json({
                message: 'Success!',
                tracks: trackLinks
            });
        } catch (dbError) {
            console.error('❌ Failed to save to database:', dbError);
            res.status(500).send('Tracks separated, but failed to save history.');
        }
    });
});

// --- NEW: FETCH ALL PAST JAMS ---
app.get('/api/history', async (req, res) => {
    try {
        const history = await Song.find().sort({ uploadedAt: -1 }); // Newest songs first
        res.json(history);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

// --- NEW: DELETE A JAM ---
app.delete('/api/history/:id', async (req, res) => {
    try {
        await Song.findByIdAndDelete(req.params.id);
        res.json({ message: 'Track deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete track' });
    }
});

app.listen(port, '127.0.0.1', () => {
    console.log(`🔥 SMART JAM SERVER is locked in on port ${port} 🔥`);
});