import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AuthController } from '../controllers/auth.controller';

const router = Router();

router.get('/profile', authenticate, AuthController.getProfile);
router.put('/profile', authenticate, AuthController.updateProfile);

//authenticate routes
router.post('/register',
   AuthController.register
);
router.post('/login',
   AuthController.login
);
router.post('/logout',
   authenticate, //middleware pour vérifier si le user est authentifié avant de deconnecter
   AuthController.logout
);

export default router;
