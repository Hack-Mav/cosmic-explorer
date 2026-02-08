import { PasswordResetForm } from '../components/Auth';
import './AuthPages.css';

function PasswordResetPage() {
  return (
    <div className="auth-page">
      <div className="auth-page-content">
        <div className="auth-page-header">
          <h1>Reset Your Password</h1>
          <p>We'll help you get back into your account</p>
        </div>
        <PasswordResetForm />
      </div>
    </div>
  );
}

export default PasswordResetPage;
