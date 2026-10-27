import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationItem } from '../models';

export interface NotificationPreferences {
  reviewComplete: boolean;
  criticalFinding: boolean;
  prBlocked: boolean;
  mentioned: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;
  private readonly PREFS_KEY = 'codelens_notif_prefs';

  readonly items = signal<NotificationItem[]>([]);
  readonly unreadCount = computed(() => this.items().filter((n) => !n.read).length);

  private defaultPreferences: NotificationPreferences = {
    reviewComplete: true,
    criticalFinding: true,
    prBlocked: true,
    mentioned: true,
  };

  constructor() {
    // Initialize with all notifications enabled by default
    this.initializePreferences();
  }

  private initializePreferences(): void {
    const stored = localStorage.getItem(this.PREFS_KEY);
    if (!stored) {
      localStorage.setItem(this.PREFS_KEY, JSON.stringify(this.defaultPreferences));
    }
  }

  getPreferences(): NotificationPreferences {
    const stored = localStorage.getItem(this.PREFS_KEY);
    return stored ? JSON.parse(stored) : this.defaultPreferences;
  }

  isNotificationEnabled(type: keyof NotificationPreferences): boolean {
    return this.getPreferences()[type] ?? true;
  }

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
