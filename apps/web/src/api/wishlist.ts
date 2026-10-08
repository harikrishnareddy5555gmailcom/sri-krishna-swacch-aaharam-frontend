import { apiClient } from './client';
import type { WishlistItemDto, AddWishlistItemInput } from '@vishkaraa/types';

export const wishlistApi = {
  getWishlist: async (): Promise<WishlistItemDto[]> => {
    const res = await apiClient.get<{ success: boolean; data: WishlistItemDto[] }>('/wishlist');
    return res.data?.data || (res.data as unknown as WishlistItemDto[]) || [];
  },

  addToWishlist: async (input: AddWishlistItemInput): Promise<WishlistItemDto> => {
    const res = await apiClient.post<{ success: boolean; data: WishlistItemDto }>('/wishlist', input);
    return res.data?.data || (res.data as unknown as WishlistItemDto);
  },

  removeFromWishlist: async (id: string): Promise<void> => {
    await apiClient.delete(`/wishlist/${id}`);
  },

  syncWishlist: async (items: AddWishlistItemInput[]): Promise<WishlistItemDto[]> => {
    const res = await apiClient.post<{ success: boolean; data: WishlistItemDto[] }>('/wishlist/sync', { items });
    return res.data?.data || (res.data as unknown as WishlistItemDto[]) || [];
  },
};
