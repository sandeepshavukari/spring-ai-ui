import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatChipsModule,
    MatSnackBarModule, MatDividerModule, MatProgressSpinnerModule
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent implements OnInit {
  user = signal<User | null>(null);
  loading = true;
  saving = false;
  editName = '';

  constructor(
    private userSvc: UserService,
    private auth: AuthService,
    private snack: MatSnackBar
  ) {}

  ngOnInit() {
    this.userSvc.getMe().subscribe({
      next: r => {
        this.user.set(r.data);
        this.editName = r.data.name;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  save() {
    if (!this.editName.trim()) return;
    this.saving = true;
    this.userSvc.updateMe({ name: this.editName.trim() }).subscribe({
      next: r => {
        this.user.set(r.data);
        this.saving = false;
        this.snack.open('Profile updated', 'OK', { duration: 2000 });
      },
      error: () => {
        this.saving = false;
        this.snack.open('Failed to update profile', 'Close', { duration: 3000 });
      }
    });
  }

  roleLabel(role: string): string {
    return role.replace('ROLE_', '').toLowerCase();
  }

  roleColor(role: string): string {
    if (role === 'ROLE_ADMIN') return 'warn';
    if (role === 'ROLE_PREMIUM') return 'accent';
    return 'primary';
  }

  logout() { this.auth.logout(); }
}
