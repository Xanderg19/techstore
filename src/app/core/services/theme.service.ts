import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  isLight = signal<boolean>(false);

  constructor() {
    const savedTheme = localStorage.getItem('ts_theme');
    if (savedTheme === 'light') {
      this.isLight.set(true);
      document.documentElement.classList.add('light-theme');
    } else {
      this.isLight.set(false);
      document.documentElement.classList.remove('light-theme');
    }
  }

  toggleTheme() {
    this.isLight.update(val => {
      const nextVal = !val;
      if (nextVal) {
        document.documentElement.classList.add('light-theme');
        localStorage.setItem('ts_theme', 'light');
      } else {
        document.documentElement.classList.remove('light-theme');
        localStorage.setItem('ts_theme', 'dark');
      }
      return nextVal;
    });
  }
}
