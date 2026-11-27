# Documento de usuario

## 1. Identidad y perfil

- **`_id`** (`String`): Identificador único del documento en NeDB, usado como `sub` en el JWT.
- **`username`** (`String`, único): Normalizado (minúsculas, sin espacios).
- **`email`** (`String`, único): Normalizado para login o recuperación.
- **`fullName`** (`String`): Nombre para logs de auditoría e interfaz.

## 2. Credenciales (Argon2id)

- **`passwordHash`** (`String`): El hash resultante de `argon2.hash()`.
- **`passwordChangedAt`** (`String ISO` / `Date`): Fecha del último cambio de contraseña. Sirve para invalidar automáticamente cualquier token emitido antes de un cambio de clave (`iat < passwordChangedAt`).

> **Nota:** No necesitas un campo `passwordSalt` separado porque Argon2 incrusta la salt criptográfica y los parámetros (`$argon2id$v=19$m=65536,t=3,p=4$...`) dentro de la misma cadena.

## 3. Control de acceso y estado (RBAC)

- **`role`** (`String`): Rol principal (ej. `"ADMIN"`, `"EDITOR"`, `"VIEWER"`).
- **`permissions`** (`Array` de `String`, opcional): Permisos granulares si llegas a necesitar algo más fino que el rol (ej. `["campanas:read", "bd:init"]`).
- **`isActive`** (`Boolean`): Borrado lógico / suspensión administrativa (`true` / `false`).
- **`tokenVersion`** (`Number`): Contador entero (inicia en `1`). Si sospechas que le robaron la sesión a un usuario, incrementas este número en BD y todos sus JWT activos quedan invalidados al instante sin esperar a que expiren.

## 4. Tokens de sesión

Para no tener tokens eternos ni guardar el token en texto plano en la base de datos:

- **`refreshTokenHash`** (`String` | `null`): Hash SHA-256 (no Argon2, porque los tokens ya tienen alta entropía y necesitas buscarlos rápido) del Refresh Token activo. Si alguien roba el archivo `usuarios.db`, no podrá usar ese hash para pedir nuevos tokens.
- **`refreshTokenExpiresAt`** (`String ISO` | `null`): Fecha de expiración del Refresh Token (ej. 7 días, mientras el Access Token JWT dura solo 15 minutos).

## 5. Anti-fuerza bruta y auditoría (OWASP)

- **`failedLoginAttempts`** (`Number`): Contador de intentos fallidos consecutivos (inicia en `0`).
- **`lockUntil`** (`String ISO` | `null`): Timestamp hasta el cual la cuenta está bloqueada tras superar el límite de intentos (ej. 5 intentos → bloqueo de 15 min).
- **`lastLoginAt`** (`String ISO` | `null`): Fecha del último acceso exitoso.
- **`lastLoginIp`** (`String` | `null`): IP desde donde se autenticó por última vez (para detectar anomalías).
- **`createdAt`** (`String ISO`): Fecha de creación.
- **`updatedAt`** (`String ISO`): Fecha de última actualización.

## Ejemplo de documento en `usuarios.db`

```json
{
  "_id": "usr_8f9a2b1c4d5e6f7a",
  "username": "edri.angulo",
  "email": "edri.angulo@broxel.com",
  "fullName": "Edri Alan Angulo",
  "passwordHash": "$argon2id$v=19$m=65536,t=3,p=4$c2FsdGFiY2RlZmdoaWprbA$9x8y7z6w5v4u3t2s1r0q...",
  "passwordChangedAt": "2026-11-26T17:00:00.000Z",
  "role": "ADMIN",
  "permissions": ["campanas:write", "menu:write", "bd:init"],
  "isActive": true,
  "tokenVersion": 1,
  "refreshTokenHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "refreshTokenExpiresAt": "2026-12-03T17:30:00.000Z",
  "failedLoginAttempts": 0,
  "lockUntil": null,
  "lastLoginAt": "2026-11-26T17:30:00.000Z",
  "lastLoginIp": "187.188.10.25",
  "createdAt": "2026-11-26T17:00:00.000Z",
  "updatedAt": "2026-11-26T17:30:00.000Z"
}
```

## Reglas de oro al usarlo en tu API

1. **Índice único en NeDB:** Al iniciar `dbUsuarios`, asegura índices únicos en `username` y `email` (`dbUsuarios.ensureIndex({ fieldName: 'username', unique: true })`).
2. **Proyección limpia (DTO de salida):** Nunca devuelvas el objeto crudo de NeDB en tus respuestas HTTP; siempre omite `passwordHash`, `refreshTokenHash` y `tokenVersion` antes de hacer `res.json()`.
3. **Doble JWT (Access + Refresh):** Emite un Access Token de vida muy corta (15m) con `{ sub: _id, role, tokenVersion }` y un Refresh Token aleatorio (`crypto.randomBytes(40).toString('hex')`) que rotas en cada renovación.
