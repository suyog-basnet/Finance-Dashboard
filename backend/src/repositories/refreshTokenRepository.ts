import { AppDataSource } from "../config/data-source";
import { RefreshToken } from "../entities/RefreshToken";

export const refreshTokenRepository = AppDataSource.getRepository(RefreshToken).extend({
  findActiveByUser(userId: string) {
    return this.find({ where: { userId, revokedAt: undefined } });
  },

  findByTokenHash(tokenHash: string) {
    return this.findOne({ where: { tokenHash } });
  },

  async revoke(id: string) {
    await this.update({ id }, { revokedAt: new Date() });
  },
});
