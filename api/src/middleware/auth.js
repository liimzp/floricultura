
// Caminho: api/src/middleware/auth.js
import { adminAuth } from '../firebaseAdmin.js';

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      error: 'Autenticação necessária. Entre na sua conta e tente novamente.',
    });
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);

    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null,
    };

    return next();
  } catch (error) {
    console.warn('Token rejeitado:', error.code || 'invalid-token');

    return res.status(401).json({
      error: 'Sua sessão é inválida ou expirou. Entre novamente.',
    });
  }
}
