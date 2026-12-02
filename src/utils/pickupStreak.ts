import { streakService } from '../services/streak';
import { bookingService } from '../services/booking';
import { getLocalDateStr } from './quizDate';
import { quizStreakFrom } from './quizHistory';

export type PickupStreakView = { streak: number; activeToday: boolean };

// Pickup streak: days in a row with at least one COMPLETED booking, dated by when it
// was completed. GET /streak/pickup is the source; until the backend has it (404),
// the same rule is applied to the user's own bookings.
export async function loadPickupStreak(bookings?: any[]): Promise<PickupStreakView> {
  const server = await streakService.getPickup();
  if (server) return { streak: server.currentStreak, activeToday: server.pickedUpToday };
  const list = bookings ?? await bookingService.getMyBookings().catch(() => []);
  const days = (Array.isArray(list) ? list : [])
    .filter((b: any) => b?.status === 'COMPLETED')
    .map((b: any) => b.completedAt || b.updatedAt)
    .filter(Boolean)
    .map((t: any) => getLocalDateStr(new Date(t)));
  return { streak: quizStreakFrom(days), activeToday: days.includes(getLocalDateStr()) };
}
