import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../models/api.model';
import { FileDocument } from '../models/file.model';
import { environment } from '../../../../environments/environment';

const API = `${environment.apiUrl}/api/files`;

@Injectable({ providedIn: 'root' })
export class FileService {
  constructor(private http: HttpClient) {}

  upload(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ApiResponse<FileDocument>>(`${API}/upload`, form);
  }

  getMyFiles() {
    return this.http.get<ApiResponse<FileDocument[]>>(API);
  }

  delete(id: number) {
    return this.http.delete<ApiResponse<void>>(`${API}/${id}`);
  }

  downloadUrl(id: number) {
    return `${API}/${id}/download`;
  }
}
