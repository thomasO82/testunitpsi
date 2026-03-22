const { PrismaClient, Prisma } = require('@prisma/client');

const prisma = new PrismaClient();

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { id: 'asc' }
    });
    res.render('users/index', { title: 'Utilisateurs', users });
  } catch (err) {
    next(err);
  }
}

function newUserForm(req, res) {
  res.render('users/new', { title: 'Creer un utilisateur', form: {} });
}

async function createUser(req, res, next) {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();

  if (!name || !email) {
    return res.status(400).render('users/new', {
      title: 'Creer un utilisateur',
      error: 'Nom et email requis.',
      form: { name, email }
    });
  }

  try {
    await prisma.user.create({
      data: { name, email }
    });
    res.redirect('/users');
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return res.status(400).render('users/new', {
        title: 'Creer un utilisateur',
        error: 'Email deja utilise.',
        form: { name, email }
      });
    }
    next(err);
  }
}

async function showUser(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).render('error', {
      title: 'Requete invalide',
      message: 'Identifiant utilisateur invalide.'
    });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).render('error', {
        title: 'Introuvable',
        message: 'Utilisateur introuvable.'
      });
    }
    res.render('users/show', { title: `Utilisateur #${id}`, user });
  } catch (err) {
    next(err);
  }
}

async function editUserForm(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).render('error', {
      title: 'Requete invalide',
      message: 'Identifiant utilisateur invalide.'
    });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).render('error', {
        title: 'Introuvable',
        message: 'Utilisateur introuvable.'
      });
    }
    res.render('users/edit', { title: `Modifier #${id}`, user });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).render('error', {
      title: 'Requete invalide',
      message: 'Identifiant utilisateur invalide.'
    });
  }

  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();

  if (!name || !email) {
    return res.status(400).render('users/edit', {
      title: `Modifier #${id}`,
      error: 'Nom et email requis.',
      user: { id, name, email }
    });
  }

  try {
    await prisma.user.update({
      where: { id },
      data: { name, email }
    });
    res.redirect(`/users/${id}`);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return res.status(400).render('users/edit', {
        title: `Modifier #${id}`,
        error: 'Email deja utilise.',
        user: { id, name, email }
      });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return res.status(404).render('error', {
        title: 'Introuvable',
        message: 'Utilisateur introuvable.'
      });
    }
    next(err);
  }
}

async function deleteUser(req, res, next) {
  const id = parseId(req.params.id);
  if (!id) {
    return res.status(400).render('error', {
      title: 'Requete invalide',
      message: 'Identifiant utilisateur invalide.'
    });
  }

  try {
    await prisma.user.delete({ where: { id } });
    res.redirect('/users');
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return res.status(404).render('error', {
        title: 'Introuvable',
        message: 'Utilisateur introuvable.'
      });
    }
    next(err);
  }
}

module.exports = {
  prisma,
  listUsers,
  newUserForm,
  createUser,
  showUser,
  editUserForm,
  updateUser,
  deleteUser
};
