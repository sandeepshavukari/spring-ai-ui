import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatChipsModule, MatSelectModule,
    MatFormFieldModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatDialogModule, MatTooltipModule, MatDividerModule
  ],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss'
})
export class AdminComponent implements OnInit {
  users = signal<User[]>([]);
  loading = true;
  savingId: number | null = null;

  displayedColumns = ['name', 'email', 'provider', 'roles', 'actions'];

  readonly allRoles = ['ROLE_USER', 'ROLE_PREMIUM', 'ROLE_ADMIN'];

  constructor(
    private userSvc: UserService,
    private snack: MatSnackBar
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.userSvc.getAllUsers().subscribe({
      next: r => { this.users.set(r.data); this.loading = false; },
      error: () => { this.loading = false; this.snack.open('Failed to load users', 'Close', { duration: 3000 }); }
    });
  }

  updateRoles(user: User, roles: string[]) {
    this.savingId = user.id;
    this.userSvc.updateRoles(user.id, roles).subscribe({
      next: r => {
        this.users.update(list => list.map(u => u.id === user.id ? r.data : u));
        this.savingId = null;
        this.snack.open('Roles updated', 'OK', { duration: 2000 });
      },
      error: () => {
        this.savingId = null;
        this.snack.open('Failed to update roles', 'Close', { duration: 3000 });
      }
    });
  }

  deleteUser(user: User) {
    if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return;
    this.userSvc.deleteUser(user.id).subscribe({
      next: () => {
        this.users.update(list => list.filter(u => u.id !== user.id));
        this.snack.open('User deleted', 'OK', { duration: 2000 });
      },
      error: () => this.snack.open('Failed to delete user', 'Close', { duration: 3000 })
    });
  }

  roleLabel(role: string) { return role.replace('ROLE_', ''); }

  roleClass(role: string) {
    if (role === 'ROLE_ADMIN') return 'chip-admin';
    if (role === 'ROLE_PREMIUM') return 'chip-premium';
    return 'chip-user';
  }

  totalUsers() { return this.users().length; }
  adminCount() { return this.users().filter(u => u.roles?.includes('ROLE_ADMIN')).length; }
  premiumCount() { return this.users().filter(u => u.roles?.includes('ROLE_PREMIUM')).length; }
}
