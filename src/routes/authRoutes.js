const { Router } = require('express');
const  authController  = require('../controllers/authController');

const router = Router();

router.post('/login', authController.login);

router.post("/refresh_token", authController.refreshToken);

router.post("/inicializar_bd", authController.inicializarDesdeArchivo);


module.exports = router;