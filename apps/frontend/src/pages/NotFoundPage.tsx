import { Link } from 'react-router-dom';
import './NotFoundPage.css';

function NotFoundPage() {
  return (
    <div className="not-found-page">
      <h1>404</h1>
      <p>Page not found</p>
      <Link to="/" className="back-link">
        Return to Home
      </Link>
    </div>
  );
}

export default NotFoundPage;
