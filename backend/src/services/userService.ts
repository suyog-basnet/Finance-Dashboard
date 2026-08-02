import { userRepository } from "../repositories/userRepository";
import { ApiError } from "../utils/ApiError";

export const userService = {
  async getById(userId: string) {
    const user = await userRepository.findOneBy({ id: userId });
    if (!user) throw ApiError.notFound("User not found");

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePictureUrl: user.profilePictureUrl,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
    };
  },

  async updateProfile(userId: string, updates: { name?: string; profilePictureUrl?: string }) {
    await userRepository.update({ id: userId }, updates);
    return this.getById(userId);
  },
};
