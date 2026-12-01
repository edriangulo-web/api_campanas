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
      session: auth,
    });
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const token = req.headers["authorization"]?.split(" ")[1] || {};
    const { refreshToken: incomingRefreshToken } = req.body;

    if (!incomingRefreshToken) {
      return res.status(400).json({ error: "El refreshToken es requerido" });
    }

    const tokenRefreshed = await service.refreshToken(
      token,
      incomingRefreshToken,
    );
    res.status(200).json({
      mensaje: "Token refrescado exitosamente",
      session: tokenRefreshed,
    });
  } catch (error) {
    next(error);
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
