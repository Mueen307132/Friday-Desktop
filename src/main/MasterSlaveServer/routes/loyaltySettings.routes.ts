import express from 'express';
import { LoyaltyController } from '../controllers/index';

const router = express.Router();

router.get('/loyaltyRewards', LoyaltyController.getRewardsList);
router.get('/loyaltyPointsEarning', LoyaltyController.getEarningsList);

export default router;
