import { Router } from 'express';
import { verifyJWT } from '../middleware/authMiddleware.js';
import {
  createOffer,
  listSentOffers,
  listReceivedOffers,
  respondOffer,
  withdrawMyOffer
} from '../controllers/offerController.js';

const router = Router();

router.post('/', verifyJWT, createOffer);
router.get('/sent', verifyJWT, listSentOffers);
router.get('/received', verifyJWT, listReceivedOffers);
router.patch('/:id/respond', verifyJWT, respondOffer);
router.patch('/:id/withdraw', verifyJWT, withdrawMyOffer);

export default router;
