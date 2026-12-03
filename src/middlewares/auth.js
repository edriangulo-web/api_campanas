const jwt = require('jsonwebtoken');
const logger = require("../config/logger");

const authenticationToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    logger.info(`[Auth]: ${req.method} ${req.originalUrl}`);
    const token =  authHeader && authHeader.split(' ')[1];

    if(!token){
        logger.warn(`[Auth]: ${req.method} ${req.originalUrl} - Token no proporcionado`);
        return res.status(401).json({
            error: 'Acceso no autorizado: Token no proporcionado'
        });
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'clave_secreta_temporal_dev');
        req.user = decoded;

        next();

    }catch(error){
        logger.warn(`[Auth]: ${req.method} ${req.originalUrl} - ${error.message}`);
        if(error.name === 'TokenExpiredError'){
            return res.status(401).json({error: 'Sesión expirada: El token ha vencido'});
        }

        return res.status(403).json({error : 'Acceso prohibido: Token inválido'});
    }
};

module.exports = authenticationToken;