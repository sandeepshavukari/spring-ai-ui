export interface FileDocument {
  id: number;
  filename: string;
  contentType: string;
  size: number;
  extractedText?: string;
  hasExtractedText: boolean;
  uploadedAt: string;
}
