import { RegisterForm } from '../components/Auth';
import { SocialAuth } from '../components/Auth';
import './AuthPages.css';

function RegisterPage() {
  return (
    <div className="auth-page">
      <div className="auth-page-content">
        <div className="auth-page-header">
          <h1>Join Cosmic Explorer</h1>
          <p>Create an account to save observations and create custom tours</p>
        </div>
        <RegisterForm />
        <SocialAuth />
      </div>
    </div>
  );
}

export default RegisterPage;
