// Un mock est un faux objet/fonction qui imite une dependance (DB, API, module)
// afin de tester sans l'utiliser pour de vrai. Ici on mock Prisma pour controler
// les reponses (succes/erreur) sans toucher a la base de donnees.
const mockPrisma = { // Objet mock pour simuler Prisma.
  user: { // Sous-objet user qui contient les methodes Prisma.
    findMany: jest.fn(), // Mock de findMany (liste).
    findUnique: jest.fn(), // Mock de findUnique (detail).
    create: jest.fn(), // Mock de create (creation).
    update: jest.fn(), // Mock de update (modification).
    delete: jest.fn() // Mock de delete (suppression).
  } // Fin user.
}; // Fin mockPrisma.

// On mock Prisma AVANT d'importer l'app.
jest.mock('@prisma/client', () => { // Remplace le module Prisma par un mock.
  class PrismaClientKnownRequestError extends Error { // Classe d'erreur Prisma simulee.
    constructor(message, options) { // Constructeur.
      super(message); // Appelle Error.
      this.code = options?.code; // Stocke le code d'erreur.
    } // Fin constructeur.
  } // Fin classe.

  return { // Objet mock retourne.
    PrismaClient: jest.fn(() => mockPrisma), // PrismaClient renvoie notre mock.
    Prisma: { PrismaClientKnownRequestError } // Expose la classe d'erreur.
  }; // Fin retour.
}); // Fin jest.mock.

const request = require('supertest'); // Importe supertest pour tester HTTP.
const { Prisma } = require('@prisma/client'); // Importe Prisma (mock) pour creer des erreurs.
const app = require('../app'); // Importe l'app Express.

function prismaError(code) { // Helper pour creer une erreur Prisma.
  return new Prisma.PrismaClientKnownRequestError('fail', { code }); // Cree l'erreur.
} // Fin helper.

beforeEach(() => { // Avant chaque test.
  mockPrisma.user.findMany.mockReset(); // Reset findMany.
  mockPrisma.user.findUnique.mockReset(); // Reset findUnique.
  mockPrisma.user.create.mockReset(); // Reset create.
  mockPrisma.user.update.mockReset(); // Reset update.
  mockPrisma.user.delete.mockReset(); // Reset delete.
}); // Fin beforeEach.

describe('Routes /users (supertest)', () => { // Groupe de tests pour les routes.
  test('GET /users -> liste des utilisateurs', async () => { // Test liste.
    const users = [ // Donnees mock.
      { id: 1, name: 'Ada', email: 'ada@example.com' }, // User 1.
      { id: 2, name: 'Bob', email: 'bob@example.com' } // User 2.
    ]; // Fin tableau.
    mockPrisma.user.findMany.mockResolvedValue(users); // Simule une reponse DB.

    const res = await request(app).get('/users'); // Appel HTTP GET.

    expect(res.statusCode).toBe(200); // Verifie le status.
    expect(res.text).toContain('Liste des utilisateurs'); // Verifie le contenu HTML.
    expect(res.text).toContain('Ada'); // Verifie un nom affiche.
    expect(mockPrisma.user.findMany).toHaveBeenCalledWith({ // Verifie l'appel Prisma.
      orderBy: { id: 'asc' } // Tri par id.
    }); // Fin expect.
  }); // Fin test.

  test('GET /users -> erreur serveur si la DB plante', async () => { // Test erreur DB.
    mockPrisma.user.findMany.mockRejectedValue(new Error('db')); // Simule erreur DB.

    const res = await request(app).get('/users'); // Appel HTTP.

    expect(res.statusCode).toBe(500); // Verifie status 500.
    expect(res.text).toContain('Erreur serveur'); // Verifie message erreur.
  }); // Fin test.

  test('GET /users/new -> formulaire de creation', async () => { // Test formulaire.
    const res = await request(app).get('/users/new'); // Appel HTTP.

    expect(res.statusCode).toBe(200); // Verifie status 200.
    expect(res.text).toContain('Creer un utilisateur'); // Verifie contenu.
  }); // Fin test.

  test('POST /users -> champs vides = 400', async () => { // Test validation.
    const res = await request(app) // Commence la requete.
      .post('/users') // Route POST.
      .type('form') // Envoi type formulaire.
      .send({ name: '', email: '' }); // Corps du formulaire.

    expect(res.statusCode).toBe(400); // Verifie status 400.
    expect(res.text).toContain('Creer un utilisateur'); // Verifie page formulaire.
    expect(mockPrisma.user.create).not.toHaveBeenCalled(); // Pas d'appel DB.
  }); // Fin test.

  test('POST /users -> creation OK = redirect', async () => { // Test creation OK.
    mockPrisma.user.create.mockResolvedValue({ id: 1 }); // Simule creation OK.

    const res = await request(app) // Commence la requete.
      .post('/users') // Route POST.
      .type('form') // Envoi type formulaire.
      .send({ name: '  Jean  ', email: '  jean@ex.com  ' }); // Corps.

    expect(res.statusCode).toBe(302); // Verifie redirection.
    expect(res.headers.location).toBe('/users'); // Verifie URL de redirection.
    expect(mockPrisma.user.create).toHaveBeenCalledWith({ // Verifie les donnees.
      data: { name: 'Jean', email: 'jean@ex.com' } // Donnees nettoyees.
    }); // Fin expect.
  }); // Fin test.

  test('POST /users -> email deja pris = 400', async () => { // Test email unique.
    mockPrisma.user.create.mockRejectedValue(prismaError('P2002')); // Simule erreur unique.

    const res = await request(app) // Commence la requete.
      .post('/users') // Route POST.
      .type('form') // Envoi type formulaire.
      .send({ name: 'A', email: 'a@b.com' }); // Corps.

    expect(res.statusCode).toBe(400); // Verifie status 400.
    expect(res.text).toContain('Creer un utilisateur'); // Verifie formulaire.
  }); // Fin test.

  test('GET /users/:id -> id invalide = 400', async () => { // Test id invalide.
    const res = await request(app).get('/users/abc'); // Appel HTTP.

    expect(res.statusCode).toBe(400); // Verifie status 400.
    expect(res.text).toContain('Requete invalide'); // Verifie message.
  }); // Fin test.

  test('GET /users/:id -> utilisateur introuvable = 404', async () => { // Test not found.
    mockPrisma.user.findUnique.mockResolvedValue(null); // Simule pas de user.

    const res = await request(app).get('/users/3'); // Appel HTTP.

    expect(res.statusCode).toBe(404); // Verifie status 404.
    expect(res.text).toContain('Introuvable'); // Verifie message.
  }); // Fin test.

  test('GET /users/:id -> details utilisateur', async () => { // Test detail.
    const user = { // User mock.
      id: 5, // Id.
      name: 'Zo', // Nom.
      email: 'zo@example.com', // Email.
      createdAt: '2024-01-01', // Date creation.
      updatedAt: '2024-01-02' // Date update.
    }; // Fin user.
    mockPrisma.user.findUnique.mockResolvedValue(user); // Simule retour.

    const res = await request(app).get('/users/5'); // Appel HTTP.

    expect(res.statusCode).toBe(200); // Verifie status 200.
    expect(res.text).toContain('Utilisateur #5'); // Verifie titre.
    expect(res.text).toContain('Zo'); // Verifie nom.
  }); // Fin test.

  test('GET /users/:id/edit -> formulaire edition', async () => { // Test edit.
    const user = { id: 7, name: 'Jen', email: 'jen@example.com' }; // User mock.
    mockPrisma.user.findUnique.mockResolvedValue(user); // Simule retour.

    const res = await request(app).get('/users/7/edit'); // Appel HTTP.

    expect(res.statusCode).toBe(200); // Verifie status 200.
    expect(res.text).toContain("Modifier l'utilisateur #7"); // Verifie contenu.
  }); // Fin test.

  test('POST /users/:id -> update OK = redirect', async () => { // Test update.
    mockPrisma.user.update.mockResolvedValue({ id: 12 }); // Simule update.

    const res = await request(app) // Commence la requete.
      .post('/users/12') // Route POST.
      .type('form') // Envoi type formulaire.
      .send({ name: 'A', email: 'a@b.com' }); // Corps.

    expect(res.statusCode).toBe(302); // Verifie redirection.
    expect(res.headers.location).toBe('/users/12'); // Verifie URL.
  }); // Fin test.

  test('POST /users/:id/delete -> delete OK = redirect', async () => { // Test delete.
    mockPrisma.user.delete.mockResolvedValue({ id: 2 }); // Simule delete.

    const res = await request(app).post('/users/2/delete'); // Appel HTTP.

    expect(res.statusCode).toBe(302); // Verifie redirection.
    expect(res.headers.location).toBe('/users'); // Verifie URL.
  }); // Fin test.
}); // Fin describe.
