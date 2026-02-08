import { LoginForm } from '../components/Auth';
import { SocialAuth } from '../components/Auth';
import './AuthPages.css';

function LoginPage() {
  return (
    <div className="auth-page">
      <div className="auth-page-content">
        <div className="auth-page-header">
          <h1>Welcome Back</h1>
          <p>Sign in to continue your cosmic exploration</p>
        </div>
        <LoginForm />
        <SocialAuth />
      </div>
    </div>
  );
}

export default LoginPage;
