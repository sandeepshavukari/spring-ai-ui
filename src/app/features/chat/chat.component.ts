import { Component, OnInit, ViewChild, ElementRef, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { RouterModule } from '@angular/router';
import { ChatService } from '../../core/services/chat.service';
import { FileService } from '../../core/services/file.service';
import { AuthService } from '../../core/services/auth.service';
import { ChatSession, Message } from '../../core/models/chat.model';

// Sentinel IDs for in-flight messages (never persisted, always negative)
const TMP_ID = -1;
const STREAMING_ID = -2;

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatToolbarModule, MatSidenavModule, MatListModule,
    MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatProgressSpinnerModule, MatTooltipModule,
    MatSnackBarModule, MatDividerModule
  ],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.scss'
})
export class ChatComponent implements OnInit {
  @ViewChild('messagesEnd') messagesEnd!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  private chatSvc = inject(ChatService);
  private fileSvc = inject(FileService);
  private auth = inject(AuthService);
  private snack = inject(MatSnackBar);

  sessions = signal<ChatSession[]>([]);
  messages = signal<Message[]>([]);
  activeSession = signal<ChatSession | null>(null);

  inputText = '';
  loading = false;
  streaming = false;
  streamingContent = '';
  attachedFileId: number | null = null;
  attachedFileName = '';
  sidenavOpen = true;

  readonly user = this.auth.user;
  readonly isPremium = this.auth.isPremium.bind(this.auth);

  ngOnInit() {
    this.loadSessions();
  }

  loadSessions() {
    this.chatSvc.getSessions().subscribe(r => this.sessions.set(r.data));
  }

  selectSession(session: ChatSession) {
    this.activeSession.set(session);
    this.messages.set([]);
    this.chatSvc.getMessages(session.id).subscribe(r => {
      this.messages.set(r.data);
      this.scrollBottom();
    });
  }

  newSession() {
    this.activeSession.set(null);
    this.messages.set([]);
    this.attachedFileId = null;
    this.attachedFileName = '';
  }

  deleteSession(session: ChatSession, event: Event) {
    event.stopPropagation();
    this.chatSvc.deleteSession(session.id).subscribe(() => {
      this.sessions.update(s => s.filter(x => x.id !== session.id));
      if (this.activeSession()?.id === session.id) this.newSession();
    });
  }

  async send() {
    const text = this.inputText.trim();
    if (!text || this.loading || this.streaming) return;

    // Optimistic user bubble (sentinel id = -1)
    const tempUser: Message = {
      id: TMP_ID,
      sessionId: this.activeSession()?.id ?? 0,
      role: 'user',
      content: text,
      fileId: this.attachedFileId ?? undefined,
      timestamp: new Date().toISOString()
    };
    this.messages.update(m => [...m, tempUser]);
    this.inputText = '';
    this.streaming = true;
    this.streamingContent = '';
    this.scrollBottom();

    const request = {
      message: text,
      sessionId: this.activeSession()?.id,
      fileId: this.attachedFileId ?? undefined
    };

    // Streaming assistant bubble (sentinel id = -2)
    const streamingMsg: Message = {
      id: STREAMING_ID,
      sessionId: this.activeSession()?.id ?? 0,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString()
    };
    this.messages.update(m => [...m, streamingMsg]);

    await this.chatSvc.streamMessage(
      request,
      chunk => {
        this.streamingContent += chunk;
        this.messages.update(msgs =>
          msgs.map(m => m.id === STREAMING_ID ? { ...m, content: this.streamingContent } : m)
        );
        this.scrollBottom();
      },
      () => {
        // Stream complete — replace in-flight sentinel messages (TMP_ID / STREAMING_ID)
        // with real DB records so the next send() doesn't produce duplicate keys (NG0955).
        this.streaming = false;
        this.attachedFileId = null;
        this.attachedFileName = '';
        this.loadSessions();
        const active = this.activeSession();
        if (active) {
          // Reload persisted messages for the current session
          this.chatSvc.getMessages(active.id).subscribe(r => {
            this.messages.set(r.data);
            this.scrollBottom();
          });
        } else {
          // New session created server-side — we don't have its ID yet, so just
          // strip the sentinels; the user can click the session in the sidebar.
          this.messages.update(msgs =>
            msgs.filter(m => m.id !== TMP_ID && m.id !== STREAMING_ID)
          );
        }
      },
      err => {
        // Error — strip BOTH sentinels so the next send() doesn't add a second TMP_ID
        this.streaming = false;
        this.messages.update(msgs =>
          msgs.filter(m => m.id !== STREAMING_ID && m.id !== TMP_ID)
        );
        this.snack.open(err, 'Close', { duration: 4000 });
      }
    );
  }

  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.loading = true;
    this.fileSvc.upload(file).subscribe({
      next: r => {
        this.attachedFileId = r.data.id;
        this.attachedFileName = file.name;
        this.loading = false;
        this.snack.open(`${file.name} attached`, 'OK', { duration: 2000 });
      },
      error: () => {
        this.loading = false;
        this.snack.open('Upload failed', 'Close', { duration: 3000 });
      }
    });
  }

  clearAttachment() {
    this.attachedFileId = null;
    this.attachedFileName = '';
  }

  logout() { this.auth.logout(); }

  private scrollBottom() {
    setTimeout(() => {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }
}
