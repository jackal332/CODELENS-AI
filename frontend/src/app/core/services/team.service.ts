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

  addMember(teamId: string, email: string): Observable<{ userId: string; teamId: string; email: string }> {
    return this.http.post<{ userId: string; teamId: string; email: string }>(
      `${this.api}/api/teams/${teamId}/members`,
      { email }
    );
  }
}
