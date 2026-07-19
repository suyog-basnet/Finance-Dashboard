import { AppDataSource } from "../config/data-source";
import { OTPCode, OTPPurpose } from "../entities/OTPCode";

export const otpRepository = AppDataSource.getRepository(OTPCode).extend({
  findActiveForUser(userId: string, purpose: OTPPurpose) {
    return this.findOne({
      where: { userId, purpose, consumedAt: undefined },
      order: { createdAt: "DESC" },
    });
  },

  async invalidateActiveForUser(userId: string, purpose: OTPPurpose) {
    await this.createQueryBuilder()
      .update(OTPCode)
      .set({ consumedAt: () => "now()" })
      .where("userId = :userId AND purpose = :purpose AND consumedAt IS NULL", { userId, purpose })
      .execute();
  },
});
