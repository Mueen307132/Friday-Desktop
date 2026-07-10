import moment from 'moment';
import { sqLiteClient } from '../../Database';
import { SQLiteDatabase } from './servicesHelper';
import InsertInTransaction from '../../Database/Generics';

class LoyaltySettingsService {
  static async getRewardsList(tierName: string) {
    try {
      const db = sqLiteClient.dB as SQLiteDatabase;
      const query = 'SELECT * FROM LoyaltyReward;';
      const rewards = await db.all(query, []);
      const tierQuery = `SELECT * FROM LoyaltyTier WHERE id=?;`;
      const tierDetails = await db.get(tierQuery, [tierName]);
      return { loyaltyRewards: rewards, tier: tierDetails };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }

  static async getEarningsList(tierId: string) {
    try {
      const db = sqLiteClient.dB as SQLiteDatabase;

      // 1. Get loyalty earnings
      const query = `SELECT * FROM LoyaltyPoint WHERE isActive = 1;`;
      const earnings = await db.all(query, []);

      // 2. Get tier details
      const tierQuery = `SELECT * FROM LoyaltyTier WHERE id = ?;`;
      const tierDetails = await db.get(tierQuery, [tierId]);

      // 3. Get active promotion for today
      const currentDateUTC = moment.utc().format('YYYY-MM-DD'); // for date comparison
      const currentDayLocal = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
      }); // e.g. "Monday"

      // Map weekday to DB column (case sensitive)
      const dayColumn = `is${currentDayLocal}On`;

      const promotionQuery = `
      SELECT * FROM LoyaltyPromotion
      WHERE isActive = 1
        AND date(startDate) <= date(?)
        AND (endDate IS NULL OR date(endDate) >= date(?))
        AND ${dayColumn} = 1
      LIMIT 1;
    `;

      const activePromotion = await db.get(promotionQuery, [
        currentDateUTC,
        currentDateUTC,
      ]);

      return {
        loyaltyEarnings: earnings,
        tier: tierDetails,
        promotion: activePromotion,
      };
    } catch (error: any) {
      throw new Error(error?.message);
    }
  }
}

export default LoyaltySettingsService;
