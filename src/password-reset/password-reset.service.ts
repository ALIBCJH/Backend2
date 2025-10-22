import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import FormData = require('form-data');

@Injectable()
export class PasswordResetService {
  private readonly britamApiUrl =
    'https://brtgw.britam.com/notifications/uat/api/v1/create/email/fullfeatured/';

  constructor(private readonly configService: ConfigService) {}

  async sendResetEmail(email: string) {
    const token = this.configService.get<string>('BRITAM_BEARER_TOKEN');
    const subscriptionKey = this.configService.get<string>('BRITAM_SUBSCRIPTION_KEY');

    const resetLink = `https://yourfrontend.com/reset-password?email=${email}`;

    const formData = new FormData();
    formData.append('ref_no', 'reset-password');
    formData.append('to', email);
    formData.append('subject', 'Password Reset Request');
    formData.append('html', `<p>Click <a href="${resetLink}">here</a> to reset your password.</p>`);
    formData.append('from_name', 'Britam Support');

    try {
      const response = await axios.post(this.britamApiUrl, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Ocp-Apim-Subscription-Key': subscriptionKey || '',
          ...formData.getHeaders(),
        },
      });

      return response.data;
    } catch (error) {
      console.error('Error sending email:', error.response?.data || error.message);
      throw new Error('Failed to send password reset email');
    }
  }
}
