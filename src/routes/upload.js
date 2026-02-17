// src/routes/upload.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authenticateToken } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const imageUpload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const fileUpload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

router.post('/image', authenticateToken, imageUpload.single('image'), (req, res) => {
  console.log('=== Upload Image ===');
  console.log('User ID:', req.user.userId);
  
  if (!req.file) {
    return res.status(400).json({ message: '没有上传图片' });
  }
  
  const fileUrl = `/uploads/${req.file.filename}`;
  const originalName = req.file.originalname;
  
  console.log('Image uploaded:', req.file.filename);
  
  res.json({
    message: '图片上传成功',
    file: {
      url: fileUrl,
      name: originalName,
      type: 'image',
      size: req.file.size
    }
  });
});

router.post('/file', authenticateToken, fileUpload.single('file'), (req, res) => {
  console.log('=== Upload File ===');
  console.log('User ID:', req.user.userId);
  console.log('File info:', req.file);
  
  if (!req.file) {
    return res.status(400).json({ message: '没有上传文件' });
  }
  
  const fileUrl = `/uploads/${req.file.filename}`;
  const originalName = req.file.originalname;
  
  console.log('File uploaded:', req.file.filename);
  
  res.json({
    message: '文件上传成功',
    file: {
      url: fileUrl,
      name: originalName,
      type: 'file',
      size: req.file.size
    }
  });
});

router.use((err, req, res, next) => {
  console.error('Upload error:', err);
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: '文件大小超过限制（最大10MB）' });
    }
    return res.status(400).json({ message: err.message });
  } else if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
});

module.exports = router;
