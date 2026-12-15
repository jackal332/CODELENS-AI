import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Team } from '../models';

@Injectable({ providedIn: 'root' })
export class TeamService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  list(): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.api}/api/teams`);
  }

  create(payload: { name: string; description?: string }): Observable<Team> {
    return this.http.post<Team>(`${this.api}/api/teams`, payload);
  }

  update(id: string, payload: { name?: string; description?: string }): Observable<Team> {
    return this.http.patch<Team>(`${this.api}/api/teams/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/teams/${id}`);
  }

  addMember(teamId: string, email: string): Observable<{ userId: string; teamId: string; email: string }> {
    return this.http.post<{ userId: string; teamId: string; email: string }>(
      `${this.api}/api/teams/${teamId}/members`,
      { email }
    );
  }

  getMembers(teamId: string): Observable<Array<{ email: string; role: string; userId: string }>> {
    return this.http.get<Array<{ email: string; role: string; userId: string }>>(
      `${this.api}/api/teams/${teamId}/members`
    );
  }

  removeMember(teamId: string, userId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.api}/api/teams/${teamId}/members/${userId}`
    );
  }
}
