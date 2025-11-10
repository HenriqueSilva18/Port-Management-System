import { inject, Injectable } from '@angular/core';
import { MatSnackBar, MatSnackBarConfig, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { TranslationService } from '../translation.service';

export interface FeedbackOptions {
  duration?: number;
  action?: string;
  horizontalPosition?: 'start' | 'center' | 'end' | 'left' | 'right';
  verticalPosition?: 'top' | 'bottom';
}

@Injectable({ providedIn: 'root' })
export class UserFeedbackService {
  private snackBar = inject(MatSnackBar);
  private translationService = inject(TranslationService);

  private readonly DEFAULT_DURATION = 5000; // 5 seconds
  private readonly SUCCESS_DURATION = 3000; // 3 seconds for success
  private readonly ERROR_DURATION = 6000; // 6 seconds for errors

  /**
   * Displays a success message to the user
   */
  showSuccess(message: string, options?: FeedbackOptions): MatSnackBarRef<TextOnlySnackBar> {
    const config: MatSnackBarConfig = {
      duration: options?.duration ?? this.SUCCESS_DURATION,
      horizontalPosition: options?.horizontalPosition ?? 'end',
      verticalPosition: options?.verticalPosition ?? 'top',
      panelClass: ['success-snackbar']
    };

    return this.snackBar.open(
      this.translationService.t(message) || message,
      options?.action || this.translationService.t('close') || 'Fechar',
      config
    );
  }

  /**
   * Displays an error message to the user
   */
  showError(message: string, options?: FeedbackOptions): MatSnackBarRef<TextOnlySnackBar> {
    const config: MatSnackBarConfig = {
      duration: options?.duration ?? this.ERROR_DURATION,
      horizontalPosition: options?.horizontalPosition ?? 'end',
      verticalPosition: options?.verticalPosition ?? 'top',
      panelClass: ['error-snackbar']
    };

    return this.snackBar.open(
      this.translationService.t(message) || message,
      options?.action || this.translationService.t('close') || 'Fechar',
      config
    );
  }

  /**
   * Displays an info message to the user
   */
  showInfo(message: string, options?: FeedbackOptions): MatSnackBarRef<TextOnlySnackBar> {
    const config: MatSnackBarConfig = {
      duration: options?.duration ?? this.DEFAULT_DURATION,
      horizontalPosition: options?.horizontalPosition ?? 'end',
      verticalPosition: options?.verticalPosition ?? 'top',
      panelClass: ['info-snackbar']
    };

    return this.snackBar.open(
      this.translationService.t(message) || message,
      options?.action || this.translationService.t('close') || 'Fechar',
      config
    );
  }

  /**
   * Displays a warning message to the user
   */
  showWarning(message: string, options?: FeedbackOptions): MatSnackBarRef<TextOnlySnackBar> {
    const config: MatSnackBarConfig = {
      duration: options?.duration ?? this.DEFAULT_DURATION,
      horizontalPosition: options?.horizontalPosition ?? 'end',
      verticalPosition: options?.verticalPosition ?? 'top',
      panelClass: ['warning-snackbar']
    };

    return this.snackBar.open(
      this.translationService.t(message) || message,
      options?.action || this.translationService.t('close') || 'Fechar',
      config
    );
  }

  /**
   * Processes API errors and displays user-friendly messages
   */
  handleApiError(error: any, defaultMessageKey: string = 'error_occurred'): void {
    let message = this.translationService.t(defaultMessageKey);

    if (error?.error) {
      // Error as array of strings
      if (Array.isArray(error.error) && error.error.length > 0) {
        message = error.error.join(', ');
      }
      // Error as string
      else if (typeof error.error === 'string') {
        message = error.error;
      }
      // Error with validation structure (ModelState)
      else if (error.error.errors && typeof error.error.errors === 'object') {
        try {
          const validationErrors = Object.values(error.error.errors).flat() as string[];
          message = validationErrors.join('; ');
        } catch (e) {
          // Fallback to default message
        }
      }
      // Error with direct message
      else if (error.error.message) {
        message = error.error.message;
      }
    } else if (error?.message) {
      message = error.message;
    }

    this.showError(message);
  }

  /**
   * Closes all open notifications
   */
  dismissAll(): void {
    this.snackBar.dismiss();
  }
}

