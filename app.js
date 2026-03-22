const path = require('path');
const express = require('express');
require('dotenv').config();

const usersRouter = require('./routes/users');
const { prisma } = require('./controllers/usersController');

const app = express();

app.set('views', path.join(__dirname, 'views'));
app.engine('twig', require('twig').__express);
app.set('view engine', 'twig');
app.set('twig options', {
  allowAsync: true,
  strictVariables: false
});

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.redirect('/users');
});

app.use('/users', usersRouter);

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Introuvable',
    message: `Route non trouvee: ${req.originalUrl}`
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    title: 'Erreur serveur',
    message: 'Une erreur interne est survenue.'
  });
});

const port = process.env.PORT ? Number(process.env.PORT) : 3000;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Serveur demarre sur http://localhost:${port}`);
  });

  process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

module.exports = app;
