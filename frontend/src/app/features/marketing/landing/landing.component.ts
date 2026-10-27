import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent {
  readonly modules = [
    {
      icon: 'rule',
      title: 'Quality gates on every PR',
      copy: 'Block merges when security, bug risk, or maintainability scores drop below your team thresholds.',
    },
    {
      icon: 'psychology',
      title: 'AI + static analysis together',
      copy: 'Combine deterministic scanners with LLM review so findings are ranked, explained, and actionable.',
    },
    {
      icon: 'groups',
      title: 'Role-aware workspaces',
      copy: 'Admins run the org, leads configure repos, developers fix findings — without leaking other teams’ data.',
    },
    {
      icon: 'insights',
      title: 'Trends, not just comments',
      copy: 'Watch quality score, issue mix, and throughput across repositories so you can coach teams with evidence.',
    },
    {
      icon: 'verified_user',
      title: 'Audit-ready operations',
      copy: 'Invites, role changes, repo config, and API keys are logged. Tokens are hashed. Sessions expire on idle.',
    },
    {
      icon: 'hub',
      title: 'GitHub-native delivery',
      copy: 'Connect a repository, receive webhooks, post review comments, and keep the conversation on the pull request.',
    },
  ];

  readonly steps = [
    { n: '01', title: 'Connect the repo', copy: 'Authorize GitHub, set pass/block thresholds, and turn on AI review.' },
    { n: '02', title: 'Open a pull request', copy: 'We queue static analysis and an AI pass against the changed files.' },
    { n: '03', title: 'Act on the gate', copy: 'Accept, dismiss, or mark false positives. The score and merge gate update live.' },
  ];
}
