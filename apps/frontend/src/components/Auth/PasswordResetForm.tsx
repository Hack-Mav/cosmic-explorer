import { useState, FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiService } from '../../services/api';
import './AuthForms.css';

export function PasswordResetForm() {
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('token');
  
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      const response = await apiService.requestPasswordReset(email);
      setMessage(response.data.message || 'Password reset link sent to your email');
      setEmail('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset link. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (!resetToken) {
      setError('Invalid reset token');
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiService.resetPassword(resetToken, newPassword);
      setMessage(response.data.message || 'Password reset successful. You can now log in.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (resetToken) {
    // Show password reset form
    return (
      <div className="auth-form-container">
        <h2 className="auth-form-title">Reset Password</h2>
        <form onSubmit={handleResetPassword} className="auth-form">
          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-success">{message}</div>}
          
          <div className="form-group">
            <label htmlFor="newPassword">New Password</label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              placeholder="At least 8 characters"
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Re-enter password"
            />
          </div>

          <button type="submit" className="auth-submit-button" disabled={isLoading}>
            {isLoading ? 'Resetting...' : 'Reset Password'}
          </button>

          <div className="auth-footer">
            <Link to="/login">Back to login</Link>
          </div>
        </form>
      </div>
    );
  }

  // Show request reset form
  return (
    <div className="auth-form-container">
      <h2 className="auth-form-title">Reset Password</h2>
      <p className="auth-form-description">
        Enter your email address and we'll send you a link to reset your password.
      </p>
      <form onSubmit={handleRequestReset} className="auth-form">
        {error && <div className="auth-error">{error}</div>}
        {message && <div className="auth-success">{message}</div>}
        
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="your@email.com"
          />
        </div>

        <button type="submit" className="auth-submit-button" disabled={isLoading}>
          {isLoading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <div className="auth-footer">
          <Link to="/login">Back to login</Link>
        </div>
      </form>
    </div>
  );
}
