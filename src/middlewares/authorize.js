const logger = require("../config/logger");

const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        logger.info(`[Authorize]: ${req.method} ${req.originalUrl}`);
        if(!req.user){
            logger.warn(`[Authorize]: ${req.method} ${req.originalUrl} - Autenticación requerida`);
            return res.status(500).json({error : 'Error de servidor: Autenticación requerida previo a autorización'});
        }

        const userRole = req.user.role || req.user.rol;

        if(!allowedRoles.includes(userRole)){
            logger.warn(`[Authorize]: ${req.method} ${req.originalUrl} - Rol no autorizado`);
            return res.status(403).json({
                error : `Acceso denegado: Se requiere alguno de los siguientes roles: [${allowedRoles.join(', ')}]`
            });
        }

        next();
    };
};

module.exports = authorize;