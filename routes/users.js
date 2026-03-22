const express = require('express');
const usersController = require('../controllers/usersController');

const router = express.Router();

router.get('/', usersController.listUsers);
router.get('/new', usersController.newUserForm);
router.post('/', usersController.createUser);
router.get('/:id', usersController.showUser);
router.get('/:id/edit', usersController.editUserForm);
router.post('/:id', usersController.updateUser);
router.post('/:id/delete', usersController.deleteUser);

module.exports = router;
