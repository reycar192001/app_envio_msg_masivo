import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private isLoggedIn = false; // estado de sesión

  constructor() {}

  login(email: string, password: string): boolean {
    if (email === 'usertest' && password === 'U$ertest2024#') {
      this.isLoggedIn = true;
      localStorage.setItem('loggedIn', 'true'); // guardar sesión local
      return true;
    }
    return false;
  }

  logout() {
    this.isLoggedIn = false;
    localStorage.removeItem('loggedIn');
  }

  isAuthenticated(): boolean {
    // si existe la sesión en localStorage o en memoria
    return this.isLoggedIn || localStorage.getItem('loggedIn') === 'true';
  }
}
