const service = require("../services/authService");

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: "Debe ingresar usuairo y contraseña",
      });
    }

    const auth = await service.login(username, password);

  
    return res.status(200).json({
      mensaje: "Autenticacion exitosa",
      session : auth
    });
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try{

  }catch(error){

  }
};

const inicializarDesdeArchivo = async (req, res, next) => {
  try {
    const usuarios = await service.inicializarDesdeArchivo();
    res.status(200).json({ results: usuarios });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, inicializarDesdeArchivo, refreshToken };
