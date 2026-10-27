import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationItem } from '../models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  readonly items = signal<NotificationItem[]>([]);
  readonly unreadCount = computed(() => this.items().filter((n) => !n.read).length);

  list(): Observable<NotificationItem[]> {
    return this.http.get<NotificationItem[]>(`${this.api}/api/notifications`).pipe(
      tap((items) => this.items.set(items))
    );
  }

  markRead(id: string): Observable<NotificationItem> {
    return this.http.post<NotificationItem>(`${this.api}/api/notifications/${id}/read`, {}).pipe(
      tap((updated) => {
        this.items.update((list) => list.map((n) => (n.id === id ? updated : n)));
      })
    );
  }

  markAllRead(): void {
    this.http.post<{ updated: number }>(`${this.api}/api/notifications/read-all`, {}).subscribe({
      next: () => {
        this.items.update((list) => list.map((n) => ({ ...n, read: true })));
      },
      error: () => {
        const unread = this.items().filter((n) => !n.read);
        unread.forEach((n) => this.markRead(n.id).subscribe({ error: () => undefined }));
      },
    });
  }
}
