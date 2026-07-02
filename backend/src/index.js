const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'backend' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'backend', route: '/api/health' });
});

app.get('/api/message', (req, res) => {
  res.json({ message: 'Deployment works!' });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
