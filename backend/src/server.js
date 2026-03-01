require('dotenv').config();
const app = require('./app');
const prisma = require('./config/prisma');

const PORT = Number(process.env.PORT || 3001);

const server = app.listen(PORT, () => {
  console.log(`[server]: Backend rodando em http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
});
