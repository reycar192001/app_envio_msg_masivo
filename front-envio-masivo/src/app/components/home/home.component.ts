import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import { WhatsappService } from 'src/app/services/whatsapp.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent {
  phone = '';
  message = '';
  sending = false;
  canSend = false;
  messageSent = false;
  successMessage = '';
  errorMessage = '';
  uploadedFiles: any[] = [];
  isDragging = false;
  wordCount = 0;
  maxWords = 3000;

  constructor(
    private router: Router,
    private authService: AuthService,
    private http: HttpClient,
    private whatsappService: WhatsappService
  ) { }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  formatPhone(event: any) {
    let value = event.target.value.replace(/\D/g, '');
    if (value.length > 9) {
      value = value.slice(0, 9);
    }

    let formatted = '';
    if (value.length > 0) {
      formatted = value.slice(0, 3);
      if (value.length > 3) {
        formatted += ' ' + value.slice(3, 6);
      }
      if (value.length > 6) {
        formatted += ' ' + value.slice(6, 9);
      }
    }
    this.phone = formatted;
  }

  updateMessageCount() {
    this.wordCount = this.message.length;
    this.updateCanSend();

    // Evitar que se escriba más allá del límite
    if (this.message.length > this.maxWords) {
      this.message = this.message.substring(0, this.maxWords);
      this.wordCount = this.maxWords;
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    const files = event.dataTransfer?.files;
    if (files) {
      this.handleFiles(files);
    }
  }

  onFileSelected(event: any) {
    const files = event.target.files;
    if (files) {
      this.handleFiles(files);
    }
  }

  handleFiles(files: FileList) {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'video/mp4'];
    const maxSize = 20 * 1024 * 1024; // 15MB
    const maxVideoSize = 20 * 1024 * 1024; // 16MB para videos MP4

    Array.from(files).forEach(file => {
      if (!allowedTypes.includes(file.type)) {
        alert(`El archivo ${file.name} no está permitido. Solo se aceptan: PDF, JPG, PNG, MP4`);
        return;
      }

      // Verificar tamaño según tipo
      const isVideo = file.type === 'video/mp4';
      const sizeLimit = isVideo ? maxVideoSize : maxSize;

      if (file.size > sizeLimit) {
        const sizeMB = (sizeLimit / (1024 * 1024)).toFixed(0);
        alert(`El archivo ${file.name} excede el tamaño máximo de ${sizeMB}MB`);
        return;
      }

      // Mostrar mensaje de carga para videos
      if (isVideo) {
        this.successMessage = '⏳ Procesando video, por favor espera...';
      }

      // Convertir archivo a Base64
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const base64 = e.target.result.split(',')[1]; // Obtener solo la parte Base64

        this.uploadedFiles.push({
          name: file.name,
          size: file.size,
          type: file.type,
          base64: base64,
          mediatype: this.getMediaType(file.type),
          mimetype: file.type,
          caption: `${file.name}`,
          fileName: file.name,
          media: base64
        });

        // Limpiar mensaje de carga para videos
        if (isVideo) {
          this.successMessage = '✅ Video cargado correctamente';
          setTimeout(() => this.successMessage = '', 2000);
        }

        this.updateCanSend();
      };

      reader.onerror = () => {
        alert(`Error al procesar el archivo ${file.name}`);
        if (isVideo) {
          this.successMessage = '';
        }
      };

      reader.readAsDataURL(file);
    });
  }

  getMediaType(mimeType: string): string {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType === 'video/mp4') return 'video';
    if (mimeType === 'application/pdf') return 'document';
    return 'document';
  }

  removeFile(index: number) {
    this.uploadedFiles.splice(index, 1);
    this.updateCanSend();
  }

  getFileIcon(type: string): string {
    if (type === 'application/pdf') return 'fas fa-file-pdf';
    if (type.startsWith('image/')) return 'fas fa-file-image';
    if (type === 'video/mp4') return 'fas fa-file-video';
    return 'fas fa-file';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  examineFiles() {
    if (this.uploadedFiles.length === 0) {
      alert('No hay archivos para examinar');
      return;
    }
    alert(`Tienes ${this.uploadedFiles.length} archivo(s) adjunto(s)`);
  }

  registerFile() {
    alert('Generando archivo de registro...');
  }

  updateCanSend() {
    const cleanPhone = this.phone.replace(/\s/g, '');
    this.canSend = (cleanPhone.length === 9 && this.message.trim().length > 0);
  }

  private separateFilesByType() {
    const videosForN8N = this.uploadedFiles.filter(file => file.type === 'video/mp4');
    const filesForWhatsApp = this.uploadedFiles.filter(file => file.type !== 'video/mp4');

    return { videosForN8N, filesForWhatsApp };
  }

  private async sendVideosToN8N(videos: any[], phone: string) {
    if (videos.length === 0) return;

    for (const video of videos) {
      try {
        const formData = new FormData();

        // Convertir base64 a Blob
        const byteCharacters = atob(video.media);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'video/mp4' });

        formData.append('video', blob, video.fileName);
        formData.append('telefono', phone);

        const response = await this.http.post('https://ronifiis.app.n8n.cloud/webhook/4b3a5b7f-c345-4ca6-aed7-8f1c110c22d3', formData).toPromise();
        console.log('✅ Video enviado a N8N:', video.fileName, response);
      } catch (error) {
        console.error('❌ Error al enviar video a N8N:', video.fileName, error);
        this.errorMessage = '❌ Error al procesar el video. Intenta nuevamente.';
      }
    }
  }


  sendMessage() {
    // Limpiar número de teléfono (remover espacios)
    const cleanPhone = this.phone.replace(/\s/g, '');

    if (!cleanPhone || !this.message) {
      this.errorMessage = 'Por favor, completa todos los campos';
      return;
    }

    // Validar que el número tenga 9 dígitos
    if (cleanPhone.length !== 9) {
      this.errorMessage = 'El número debe tener 9 dígitos';
      return;
    }

    this.sending = true;
    this.updateCanSend();
    this.errorMessage = '';
    this.successMessage = '';

    // Agregar prefijo 51 si no lo tiene
    const phoneWithPrefix = cleanPhone.startsWith('51') ? cleanPhone : '51' + cleanPhone;

    // Separar archivos por tipo
    const { videosForN8N, filesForWhatsApp } = this.separateFilesByType();

    console.log('Enviando mensaje:', {
      telefono: phoneWithPrefix,
      mensajeLongitud: this.message.length,
      videosParaN8N: videosForN8N.length,
      archivosParaWhatsApp: filesForWhatsApp.length
    });

    // Preparar archivos para envío
    const filesToSend = filesForWhatsApp.map(file => ({
      mediatype: file.mediatype,
      mimetype: file.mimetype,
      caption: file.caption,
      fileName: file.fileName,
      media: file.media
    }));

    if (videosForN8N.length > 0) {
      this.sendVideosToN8N(videosForN8N, phoneWithPrefix);
    }

    console.log('Enviando mensaje:', {
      telefono: phoneWithPrefix,
      mensajeLongitud: this.message.length,
      cantidadArchivos: filesToSend.length,
      archivosDetalle: filesToSend.map(f => ({
        nombre: f.fileName,
        tipo: f.mediatype,
        mime: f.mimetype,
        base64Length: f.media.length,
        primeros30: f.media.substring(0, 30) + '...',
        ultimos30: '...' + f.media.substring(f.media.length - 30)
      }))
    });

    // Enviar con o sin archivos
    const sendObservable = filesToSend.length > 0
      ? this.whatsappService.sendMessageWithFiles(phoneWithPrefix, this.message, filesToSend)
      : this.whatsappService.sendMessage(phoneWithPrefix, this.message);

    sendObservable.subscribe({
      next: (response) => {
        this.sending = false;
        this.successMessage = '✅ Mensaje enviado correctamente';
        this.phone = '';
        this.message = '';
        this.wordCount = 0;
        this.uploadedFiles = [];
        this.updateCanSend();
        this.canSend = false;
        console.log('Respuesta:', response);

        // Limpiar mensaje después de 3 segundos
        setTimeout(() => {
          this.successMessage = '';
        }, 3000);
      },
      error: (error) => {
        this.sending = false;

        // Considerar 201 como éxito
        if (error.status === 201, 400) {
          this.successMessage = '✅ Mensaje enviado correctamente';
          this.phone = '';
          this.message = '';
          this.wordCount = 0;
          this.uploadedFiles = [];
          console.log('✅ Respuesta del backend:', error);
          // Limpiar mensaje después de 3 segundos
          setTimeout(() => {
            this.successMessage = '';
          }, 3000);
          return; // salir del error handler
        }

        this.errorMessage = '❌ Error al enviar el mensaje. Por favor, intenta nuevamente.';
        console.error('Error completo:', error);

        if (error.status === 0) {
          this.errorMessage = '❌ Error de conexión. Verifica tu conexión a internet.';
        } else if (error.status === 401) {
          this.errorMessage = '❌ Error de autenticación. Credenciales inválidas.';
        } else if (error.status === 413) {
          this.errorMessage = '❌ El archivo es demasiado grande. Máximo 16MB para videos.';
        } else if (error.status === 500) {
          this.errorMessage = '❌ Error del servidor. Intenta más tarde.';
        }
      }
    });
  }
}
