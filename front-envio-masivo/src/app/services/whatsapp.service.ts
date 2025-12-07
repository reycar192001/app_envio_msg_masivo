import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment.prod';

@Injectable({
  providedIn: 'root'
})
export class WhatsappService {

  private apiUrl = '/whatsapp-bulk-sender-api/api/envio/whatsapp-media-grupal-queue';
  //private apiUrl = environment.apiUrl; 

  constructor(private http: HttpClient) {}

  // Método para enviar mensaje sin archivos
  sendMessage(phone: string, message: string): Observable<any> {
    const body = {
      from: 'OSTEOPERU',
      channel: 'WHATSAPP',
      number: phone,
      text: message,
      files: []
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic dXNlcnRlc3Q6VSRlcnRlc3QyMDI0Iw=='
    });

    return this.http.post(this.apiUrl, body, { headers });
  }

  // Método para enviar mensaje con archivos
  sendMessageWithFiles(phone: string, message: string, files: any[]): Observable<any> {
    const body = {
      from: 'OSTEOPERU',
      channel: 'WHATSAPP',
      number: phone,
      text: message,
      files: files
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic dXNlcnRlc3Q6VSRlcnRlc3QyMDI0Iw=='
    });

    return this.http.post(this.apiUrl, body, { headers });
  }

  // Método para envío masivo (múltiples números)
  sendBulkMessages(messages: any[]): Observable<any> {
    const body = {
      from: 'OSTEOPERU',
      channel: 'WHATSAPP',
      messages: messages
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Basic dXNlcnRlc3Q6VSRlcnRlc3QyMDI0Iw=='
    });

    return this.http.post(this.apiUrl, body, { headers });
  }
}
