const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 41122;

const DATA_DIR = path.join(__dirname, 'data');
const SECRETS_FILE = path.join(DATA_DIR, 'secrets.json');
const WISHES_FILE = path.join(DATA_DIR, 'wishes.json');
const BLESSINGS_FILE = path.join(DATA_DIR, 'blessings.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(SECRETS_FILE)) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify([]));
}

if (!fs.existsSync(WISHES_FILE)) {
  fs.writeFileSync(WISHES_FILE, JSON.stringify([]));
}

if (!fs.existsSync(BLESSINGS_FILE)) {
  fs.writeFileSync(BLESSINGS_FILE, JSON.stringify([]));
}

app.use(cors());
app.use(express.json());

function readSecrets() {
  const data = fs.readFileSync(SECRETS_FILE, 'utf8');
  return JSON.parse(data);
}

function writeSecrets(secrets) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify(secrets, null, 2));
}

function readWishes() {
  const data = fs.readFileSync(WISHES_FILE, 'utf8');
  return JSON.parse(data);
}

function writeWishes(wishes) {
  fs.writeFileSync(WISHES_FILE, JSON.stringify(wishes, null, 2));
}

function readBlessings() {
  const data = fs.readFileSync(BLESSINGS_FILE, 'utf8');
  return JSON.parse(data);
}

function writeBlessings(blessings) {
  fs.writeFileSync(BLESSINGS_FILE, JSON.stringify(blessings, null, 2));
}

app.post('/api/secrets', (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '秘密内容不能为空' });
    }

    const secrets = readSecrets();
    const newSecret = {
      id: uuidv4(),
      content: content.trim(),
      status: '已宽恕',
      createdAt: new Date().toISOString()
    };

    secrets.push(newSecret);
    writeSecrets(secrets);

    res.json({
      success: true,
      message: '你的秘密已被宽恕',
      secret: newSecret
    });
  } catch (error) {
    console.error('保存秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/secrets/random', (req, res) => {
  try {
    const secrets = readSecrets();
    const forgivenSecrets = secrets.filter(s => s.status === '已宽恕');

    if (forgivenSecrets.length === 0) {
      return res.json({
        hasSecret: false,
        message: '还没有被宽恕的秘密，成为第一个分享的人吧'
      });
    }

    const randomIndex = Math.floor(Math.random() * forgivenSecrets.length);
    const randomSecret = forgivenSecrets[randomIndex];

    res.json({
      hasSecret: true,
      secret: {
        id: randomSecret.id,
        content: randomSecret.content,
        status: randomSecret.status
      }
    });
  } catch (error) {
    console.error('获取随机秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.post('/api/wishes', (req, res) => {
  try {
    const { content, isPublic } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '愿望内容不能为空' });
    }

    const wishes = readWishes();
    const newWish = {
      id: uuidv4(),
      content: content.trim(),
      isPublic: isPublic !== false,
      blessingCount: 0,
      createdAt: new Date().toISOString()
    };

    wishes.push(newWish);
    writeWishes(wishes);

    res.json({
      success: true,
      message: newWish.isPublic ? '你的愿望已放入愿望墙，愿它被温柔以待' : '你的愿望已被私密保存，愿它早日实现',
      wish: newWish
    });
  } catch (error) {
    console.error('保存愿望时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/wishes/public', (req, res) => {
  try {
    const wishes = readWishes();
    const blessings = readBlessings();

    const blessingCountMap = {};
    blessings.forEach(b => {
      blessingCountMap[b.wishId] = (blessingCountMap[b.wishId] || 0) + 1;
    });

    const publicWishes = wishes
      .filter(w => w.isPublic)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(w => ({
        id: w.id,
        content: w.content,
        blessingCount: blessingCountMap[w.id] || 0,
        createdAt: w.createdAt
      }));

    res.json({
      wishes: publicWishes
    });
  } catch (error) {
    console.error('获取公开愿望时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.post('/api/wishes/:id/blessings', (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '祝福内容不能为空' });
    }

    const wishes = readWishes();
    const wish = wishes.find(w => w.id === id);

    if (!wish) {
      return res.status(404).json({ error: '愿望不存在' });
    }

    if (!wish.isPublic) {
      return res.status(403).json({ error: '私密愿望不能送祝福' });
    }

    const blessings = readBlessings();
    const newBlessing = {
      id: uuidv4(),
      wishId: id,
      content: content.trim(),
      createdAt: new Date().toISOString()
    };

    blessings.push(newBlessing);
    writeBlessings(blessings);

    const newBlessingCount = blessings.filter(b => b.wishId === id).length;

    res.json({
      success: true,
      message: '你的祝福已送达',
      blessing: newBlessing,
      blessingCount: newBlessingCount
    });
  } catch (error) {
    console.error('送祝福时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/wishes/:id/blessings', (req, res) => {
  try {
    const { id } = req.params;

    const wishes = readWishes();
    const wish = wishes.find(w => w.id === id);

    if (!wish) {
      return res.status(404).json({ error: '愿望不存在' });
    }

    if (!wish.isPublic) {
      return res.status(403).json({ error: '私密愿望不能查看祝福' });
    }

    const blessings = readBlessings();
    const wishBlessings = blessings
      .filter(b => b.wishId === id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      blessings: wishBlessings
    });
  } catch (error) {
    console.error('获取祝福列表时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`忏悔室后端服务运行在 http://localhost:${PORT}`);
});
